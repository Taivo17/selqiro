// Fixed offline fixture. The observer has its own PID and mount namespaces.
// Count one incoming copy on loopback. Keep at most 40 header bytes per frame.
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <errno.h>
#include <linux/capability.h>
#include <linux/filter.h>
#include <linux/if_ether.h>
#include <linux/if_packet.h>
#include <net/if.h>
#include <poll.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#define CHECK(test,tag) do { if (!(test)) { fprintf(stderr,"METER_STOP %s\n",tag); _exit(70); } } while (0)
enum { HEADER=40, ORIGIN=18443, SYN=2, ACK=16 };
#include "management.h"
struct counters { unsigned long long rx,tx; };
struct flow {
    struct split split;
    unsigned client,packets,syn,reply,sent_data,received_data,reported,frames;
    enum { NORMAL, ARMED, OMITTED } fault;
    unsigned calibration,client_fin,server_fin,resets;
    unsigned sealed,extra,extra_syn,extra_reply;
};

static struct counters counters(void) {
    FILE *f=fopen("/proc/net/dev","r");
    char line[512],name[32];
    CHECK(f && fgets(line,sizeof(line),f) && fgets(line,sizeof(line),f),"stats-open");
    unsigned long long v[16];
    CHECK(fgets(line,sizeof(line),f) && sscanf(line,
        " %31[^:]: %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu",
        name,&v[0],&v[1],&v[2],&v[3],&v[4],&v[5],&v[6],&v[7],
        &v[8],&v[9],&v[10],&v[11],&v[12],&v[13],&v[14],&v[15])==17,"stats-read");
    CHECK(!strcmp(name,"lo") && !fgets(line,sizeof(line),f) && feof(f) && !ferror(f)
        && fclose(f)==0,"interfaces");
    CHECK(!v[2] && !v[3] && !v[10] && !v[11],"interface-loss");
    return (struct counters){v[1],v[9]};
}

static int open_meter(int index) {
    CHECK(index>0 && prctl(PR_GET_NO_NEW_PRIVS,0,0,0,0)==1,"setup");
    struct __user_cap_header_struct h={.version=_LINUX_CAPABILITY_VERSION_3};
    struct __user_cap_data_struct caps[2]={{0}};
    CHECK(syscall(SYS_capget,&h,caps)==0 && caps[0].effective==(1u<<CAP_NET_RAW)
        && caps[0].permitted==caps[0].effective && !caps[1].effective && !caps[1].permitted,"initial-caps");
    // Protocol zero: no packets can arrive until the header limit is installed.
    int fd=socket(AF_PACKET,SOCK_DGRAM|SOCK_NONBLOCK|SOCK_CLOEXEC,0);
    CHECK(fd>=0,"packet-open");
    memset(caps,0,sizeof(caps));
    CHECK(syscall(SYS_capset,&h,caps)==0 && syscall(SYS_capget,&h,caps)==0,"drop-caps");
    for(int i=0;i<2;++i)
        CHECK(!caps[i].effective && !caps[i].permitted && !caps[i].inheritable,"remaining-caps");
    struct sock_filter header[]={BPF_STMT(BPF_RET|BPF_K,HEADER)};
    struct sock_fprog filter={.len=1,.filter=header};
    const int yes=1;
    CHECK(setsockopt(fd,SOL_SOCKET,SO_ATTACH_FILTER,&filter,sizeof(filter))==0,"header-limit");
    CHECK(setsockopt(fd,SOL_PACKET,PACKET_IGNORE_OUTGOING,&yes,sizeof(yes))==0,"loopback-copy");
    struct sockaddr_ll addr={.sll_family=AF_PACKET,.sll_protocol=htons(ETH_P_ALL),.sll_ifindex=index};
    CHECK(bind(fd,(struct sockaddr *)&addr,sizeof(addr))==0,"packet-bind");
    return fd;
}

static unsigned word(const uint8_t *p) { return ((unsigned)p[0]<<8)|p[1]; }
static void inspect(struct flow *s,const uint8_t *b) {
    static const uint8_t loopback[8]={127,0,0,1,127,0,0,1};
    CHECK(b[0]==0x45 && b[9]==IPPROTO_TCP && !(word(b+6)&0xbfff)
        && !memcmp(b+12,loopback,sizeof(loopback)),"unexpected-ip");
    unsigned src=word(b+20),dst=word(b+22),flags=b[33],headers=20+4*(b[32]>>4);
    CHECK(src!=53 && dst!=53 && src!=80 && dst!=80 &&
          src!=443 && dst!=443 && src!=5432 && dst!=5432 && src!=6543 && dst!=6543,
          "forbidden-packet");
    CHECK(headers>=HEADER && word(b+2)>=headers && ++s->frames<=2048,"frame");
    if(s->calibration) {
        const unsigned server=s->calibration==1 ? 18444 : 18445;
        const unsigned client=s->calibration==1 ? 19470 : 19471;
        int out=src==client && dst==server;
        CHECK((out || (src==server && dst==client)) && word(b+2)==headers &&
              s->frames<=32 && !(flags&4),"control-flow");
        if(!s->packets) CHECK(out && flags==SYN,"control-first");
        if(flags&SYN) {
            if(out) CHECK(flags==SYN && ++s->syn==1,"control-syn");
            else CHECK(flags==(SYN|ACK) && ++s->reply==1,"control-reply");
        }
        if(flags&1) {
            CHECK((flags&ACK) && s->reply==1,"control-close");
            if(out) CHECK(++s->client_fin==1,"control-client-fin");
            else CHECK(s->client_fin && ++s->server_fin==1,"control-server-fin");
        }
        ++s->packets;
        return;
    }
    // Once every role has exited, no traffic belongs to the work interval.
    // Count it independently until the next barrier. Never add an allowed tuple.
    if(s->sealed) {
        ++s->extra;
        ++s->packets;
        if(flags==SYN) ++s->extra_syn;
        if(flags==(SYN|ACK)) ++s->extra_reply;
        return;
    }
    if(management_frame(&s->split,src,dst,flags,word(b+2)-headers)) {
        ++s->packets;
        return;
    }
    if(!s->client) {
        CHECK(dst==ORIGIN && src>1023 && src!=ORIGIN && (flags&(SYN|ACK))==SYN,"first-syn");
        s->client=src;
    }
    int outbound=src==s->client && dst==ORIGIN;
    CHECK(outbound || (src==ORIGIN && dst==s->client),"unexpected-flow");
    if(flags&SYN) {
        if(outbound) CHECK(!(flags&ACK) && ++s->syn==1,"client-syn");
        else CHECK((flags&ACK) && ++s->reply==1,"server-syn");
    }
    if(flags&4) ++s->resets;
    if(flags&1) {
        if(outbound) ++s->client_fin;
        else ++s->server_fin;
    }
    if(word(b+2)>headers) {
        if(outbound) ++s->sent_data;
        else ++s->received_data;
        // Test fault: keep every validation and both kernel counters intact.
        // Leave one actual server data frame out of the application total.
        if(!outbound && s->fault==ARMED) {
            s->fault=OMITTED;
            return;
        }
    }
    ++s->split.gateway;
    ++s->packets;
}

// The handoff interruption is a distinct, stopped protocol. A data-free
// connection cannot satisfy a normal V snapshot or a normal final verdict.
static int stopped_handoff(const struct flow *s) {
    return s->syn==1 && s->reply==1 && !s->sent_data && !s->received_data &&
           !s->resets && s->client_fin==1 && s->server_fin==1 && s->packets>=5;
}

enum disposition { INVALID, LOCAL, FOREIGN_RX, FOREIGN_TX };

// Both real samples and the in-memory control must pass this same decision.
// Only a received copy on the known loopback interface enters the ledger.
static enum disposition frame(int index,struct flow *s,const uint8_t *b,ssize_t n,
                              const struct sockaddr_ll *addr,socklen_t len) {
    if(n!=HEADER || len<offsetof(struct sockaddr_ll,sll_addr) || len>sizeof(*addr) ||
       addr->sll_family!=AF_PACKET || addr->sll_protocol!=htons(ETH_P_IP) ||
       addr->sll_ifindex<=0) return INVALID;
    if(addr->sll_ifindex!=index) {
        if(addr->sll_pkttype==PACKET_HOST) return FOREIGN_RX;
        if(addr->sll_pkttype==PACKET_OUTGOING) return FOREIGN_TX;
        return INVALID;
    }
    if(addr->sll_pkttype!=PACKET_HOST) return INVALID;
    inspect(s,b);
    return LOCAL;
}

struct synthetic { unsigned local,rx,tx; };

static struct synthetic self_test(int index,unsigned phase) {
    // Same plausible SYN in all three cases. Change only the interface and
    // direction. No descriptor, packet transmission or real flow state here.
    CHECK(index>0 && (phase==1 || phase==2),"control-context");
    uint8_t b[HEADER]={[0]=0x45,[3]=HEADER,[8]=64,[9]=IPPROTO_TCP,
                       [12]=127,[15]=1,[16]=127,[19]=1,[32]=0x50,[33]=SYN};
    uint16_t ports[]={htons(phase==1 ? 19470 : 19471),htons(phase==1 ? 18444 : 18445)};
    memcpy(b+20,ports,sizeof(ports));
    struct sockaddr_ll addr={.sll_family=AF_PACKET,.sll_protocol=htons(ETH_P_IP),
                             .sll_ifindex=index,.sll_pkttype=PACKET_HOST};
    struct flow probe={.calibration=phase};
    struct synthetic result={0};
    result.local=frame(index,&probe,b,sizeof(b),&addr,sizeof(addr))==LOCAL;
    CHECK(result.local && probe.syn==1 && probe.frames==1 && probe.packets==1,"synthetic-local");
    addr.sll_ifindex=index==1 ? 2 : 1;
    result.rx=frame(index,&probe,b,sizeof(b),&addr,sizeof(addr))==FOREIGN_RX;
    addr.sll_pkttype=PACKET_OUTGOING;
    result.tx=frame(index,&probe,b,sizeof(b),&addr,sizeof(addr))==FOREIGN_TX;
    CHECK(result.rx && result.tx && probe.frames==1 && probe.packets==1,"synthetic-interface");
    return result;
}

static void drain(int fd,int index,struct flow *s) {
    for(;;) {
        uint8_t b[HEADER];
        struct sockaddr_ll addr={0};
        socklen_t len=sizeof(addr);
        ssize_t n=recvfrom(fd,b,sizeof(b),0,(struct sockaddr *)&addr,&len);
        if(n<0 && errno==EAGAIN) break;
        CHECK(frame(index,s,b,n,&addr,len)==LOCAL,"unexpected-frame");
    }
    // Reading PACKET_STATISTICS resets both socket counters.
    struct tpacket_stats stats={0};
    socklen_t len=sizeof(stats);
    CHECK(getsockopt(fd,SOL_PACKET,PACKET_STATISTICS,&stats,&len)==0
        && len==sizeof(stats) && !stats.tp_drops && stats.tp_packets<=2048,"capture-loss");
    s->reported+=stats.tp_packets;
}

static struct counters barrier(int fd,int index,struct flow *s,struct counters before) {
    CHECK(usleep(150000)==0,"barrier");
    drain(fd,index,s);
    struct counters now=counters();
    CHECK(s->frames==s->reported && now.rx>=before.rx && now.tx>=before.tx &&
          now.rx-before.rx==s->frames && now.tx-before.tx==s->frames,"boundary-count");
    return now;
}

static void receipt(int fd,int index,struct flow *s,struct counters *base,int omit) {
    struct counters end=barrier(fd,index,s,*base);
    CHECK(s->syn==1 && s->reply==1 && s->client_fin==1 && s->server_fin==1 &&
          s->packets==s->frames && s->packets>=5,"control-missing");
    const char *phase=s->calibration==1 ? "pre" : "post";
    struct synthetic test=self_test(index,s->calibration);
    printf("SAMPLED %s\n",phase);
    // Deliberate lost receipt. Never allow this measurement to authorize work.
    if(omit) {
        char c;
        CHECK(read(STDIN_FILENO,&c,1)==1 && c=='X',"abort-only");
        _exit(72);
    }
    printf("CAL %s syn=1 reply=1 packets=%u kernel=%u rx=%llu tx=%llu drops=0 "
           "synthetic_local=%u synthetic_rx=%u synthetic_tx=%u\n",
           phase,s->packets,s->reported,end.rx-base->rx,end.tx-base->tx,
           test.local,test.rx,test.tx);
    *base=end;
    *s=(struct flow){0};
}

int main(int argc,char **argv) {
    int management=argc==2 && !strcmp(argv[1],"management");
    CHECK(management || argc==1,"mode");
    alarm(150);
    CHECK(setvbuf(stdout,NULL,_IONBF,0)==0,"output");
    struct counters before=counters();
    int index=(int)if_nametoindex("lo");
    int fd=open_meter(index);
    struct flow s={.calibration=1},work={0};
    struct counters work_start={0},work_end={0};
    int done=0,empty=0,handoff=0;
    unsigned seq=0,checked=0,snapshot=0,audited=0;
    puts("READY");
    for(;;) {
        struct pollfd fds[]={{fd,POLLIN,0},{STDIN_FILENO,POLLIN,0}};
        CHECK(poll(fds,2,1000)>=0 && !(fds[0].revents&~POLLIN),"capture-poll");
        drain(fd,index,&s);
        if(!fds[1].revents) continue;
        char c;
        CHECK(read(STDIN_FILENO,&c,1)==1,"controller-closed");
        if(s.calibration==1) {
            CHECK(c=='B' || c=='b',"start-control");
            receipt(fd,index,&s,&before,c=='b');
            work_start=before;
            continue;
        }
        if(s.calibration==2) {
            CHECK(c=='Z' || (!empty && c=='z'),"end-control");
            receipt(fd,index,&s,&before,c=='z');
            done=1;
            continue;
        }
        if(done) {
            CHECK(c=='F',"finish-only");
            break;
        }
        if(c=='J' || c=='Y') {
            CHECK(management && !checked && s.fault==NORMAL && ++seq<=10000,"management-mode");
            barrier(fd,index,&s,before);
            CHECK(s.syn==1 && s.reply==1 && s.sent_data && s.received_data &&
                  !s.resets && !s.client_fin && !s.server_fin,"management-overlap");
            if(c=='J') {
                CHECK(!s.split.armed && s.split.gateway==s.frames,"management-order");
                s.split.armed=1;
                printf("WINDOW %u %u\n",seq,s.client);
            } else {
                CHECK(!s.split.closed,"management-duplicate");
                split_check(&s.split,s.frames);
                s.split.closed=1;
                printf("CLOSED %u\n",seq);
            }
            continue;
        }
        if(c=='L') {
            CHECK(checked && !s.sealed && s.fault==NORMAL && ++seq<=10000,"seal-order");
            struct counters now=barrier(fd,index,&s,before);
            CHECK(snapshot>3 && snapshot==s.packets && s.packets==s.reported,"seal-count");
            s.sealed=s.packets;
            printf("COUNT %u packets=%u kernel=%u rx=%llu tx=%llu drops=0\n",
                   seq,s.packets,s.reported,now.rx-before.rx,now.tx-before.tx);
            continue;
        }
        if(c=='R') {
            // Test only. Clear the live application sum, never any kernel statistic.
            CHECK(s.sealed && !audited && s.packets==s.sealed && !s.extra,"reset-order");
            s.packets=0;
            puts("INJECTED");
            continue;
        }
        if(c=='K') {
            CHECK(s.sealed && !audited && ++seq<=10000,"audit-order");
            struct counters now=barrier(fd,index,&s,before);
            audited=s.frames;
            printf("LEDGER %u packets=%u kernel=%u rx=%llu tx=%llu drops=0 "
                   "extra=%u syn=%u reply=%u\n",seq,s.packets,s.reported,
                   now.rx-before.rx,now.tx-before.tx,s.extra,s.extra_syn,s.extra_reply);
            if(management) split_receipt(&s.split,seq,s.frames,s.client,index);
            continue;
        }
        if(c=='E' || c=='N') {
            // N concludes a stopped, ungranted trial. It cannot authorize
            // a page or replace the snapshot required by the normal path.
            empty=c=='N';
            CHECK(seq && checked==(empty ? 0u : 1u),"work-end");
            work_end=barrier(fd,index,&s,before);
            // The one-packet omission is already stopped at V. It can only
            // produce a diagnostic failure. All other granted trials need L and K.
            CHECK(empty || s.fault==OMITTED ||
                  (s.sealed && audited && s.frames==audited),"missing-or-changed-audit");
            if(empty) CHECK(!s.frames && !s.packets && !s.reported &&
                            s.fault==NORMAL,"traffic-without-grant");
            work=s;
            before=work_end;
            s=(struct flow){.calibration=2};
            puts("POST_READY");
            continue;
        }
        if(c=='A') {
            CHECK(seq && !checked && s.fault==NORMAL && s.sent_data && s.received_data,"arming");
            s.fault=ARMED;
            puts("ARMED");
            continue;
        }
        CHECK(++seq<=10000,"sequence");
        if(c=='?') {
            printf("LIVE %u\n",seq);
            continue;
        }
        // The entire response is held at the gateway until this snapshot
        // is independently checked. No success/failure flag in the reply.
        CHECK((c=='V' || c=='H') && !checked++ && usleep(150000)==0,"snapshot");
        handoff=c=='H';
        CHECK(!management || (!handoff && s.split.closed),"management-required");
        drain(fd,index,&s);
        struct counters now=counters();
        CHECK(now.rx>=before.rx && now.tx>=before.tx,"snapshot-counters");
        if(handoff) CHECK(stopped_handoff(&s),"handoff-flow");
        else CHECK(s.syn==1 && s.reply==1 && s.sent_data && s.received_data,"snapshot-flow");
        snapshot=s.packets;
        printf("COUNT %u packets=%u kernel=%u rx=%llu tx=%llu drops=0\n",
               seq,s.packets,s.reported,now.rx-before.rx,now.tx-before.tx);
        if(management) split_receipt(&s.split,seq,s.frames,s.client,index);
    }
    // Do not admit any packet after the final control.
    barrier(fd,index,&s,before);
    CHECK(close(fd)==0 && !s.frames,"incomplete");
    CHECK(work.packets>=snapshot && work.packets>=work.sealed,"counter-reset");
    CHECK(!work.extra && (!work.sealed || work.frames==work.sealed),"unattributed");
    CHECK(work.packets==work.reported && work_end.rx-work_start.rx==work.packets &&
          work_end.tx-work_start.tx==work.packets,"counter-mismatch");
    CHECK(work.fault==NORMAL,"unexpected-injection");
    if(management) {
        CHECK(!empty && work.split.closed,"management-final");
        split_check(&work.split,work.frames);
    }
    if(empty) {
        CHECK(!work.frames && !work.packets && work_end.rx==work_start.rx &&
              work_end.tx==work_start.tx,"nonempty-work");
        puts("METER_EMPTY packets=0 rx=0 tx=0 drops=0");
        return 0;
    }
    if(handoff) {
        CHECK(stopped_handoff(&work),"handoff-incomplete");
        printf("METER_HANDOFF syn=1 forbidden=0 unexpected=0 packets=%u rx=%llu tx=%llu drops=0 payload=0\n",
               work.packets,work_end.rx-work_start.rx,work_end.tx-work_start.tx);
        return 0;
    }
    CHECK(work.syn==1 && work.reply==1 && work.sent_data && work.received_data,"incomplete");
    printf("METER_PASS syn=1 forbidden=0 unexpected=0 packets=%u rx=%llu tx=%llu drops=0\n",
           work.packets,work_end.rx-work_start.rx,work_end.tx-work_start.tx);
    return 0;
}
