// Disposable loopback control. No role, credential, DNS or HTTP traffic.
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <errno.h>
#include <linux/capability.h>
#include <stdio.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#define CHECK(test) do { if (!(test)) _exit(71); } while (0)

static int tcp(void) {
    int fd=socket(AF_INET,SOCK_STREAM|SOCK_CLOEXEC,0);
    CHECK(fd>=0);
    return fd;
}

int main(int argc,char **argv) {
    alarm(5);
    CHECK(argc==2);
    int stray=!strcmp(argv[1],"stray");
    CHECK(stray || !strcmp(argv[1],"pre") || !strcmp(argv[1],"post"));
    int offset=stray ? 2 : !strcmp(argv[1],"post");
    CHECK(getuid()==12012 && geteuid()==12012 && getgid()==12012 && getegid()==12012);
    CHECK(prctl(PR_GET_NO_NEW_PRIVS,0,0,0,0)==1);
    struct __user_cap_header_struct h={.version=_LINUX_CAPABILITY_VERSION_3};
    struct __user_cap_data_struct caps[2]={{0}};
    CHECK(syscall(SYS_capget,&h,caps)==0);
    for(int i=0;i<2;++i)
        CHECK(!caps[i].effective && !caps[i].permitted && !caps[i].inheritable);

    if(!stray) {
        // Already verified by the independent canary. A closed port is not a denial.
        struct sockaddr_in blocked={.sin_family=AF_INET,.sin_port=htons(18443),
                                    .sin_addr.s_addr=htonl(0x7f000002)};
        int bad=tcp();
        CHECK(connect(bad,(void *)&blocked,sizeof(blocked))==-1 && errno==EACCES);
        CHECK(close(bad)==0);
    }

    // A single, payload-free handshake, with a different tuple at each boundary.
    struct sockaddr_in local={.sin_family=AF_INET,.sin_port=htons(18444+offset),
                              .sin_addr.s_addr=htonl(INADDR_LOOPBACK)};
    struct sockaddr_in source=local,peer={0};
    source.sin_port=htons(19470+offset);
    int listener=tcp(),client=tcp();
    CHECK(bind(listener,(void *)&local,sizeof(local))==0 && listen(listener,1)==0);
    CHECK(bind(client,(void *)&source,sizeof(source))==0);
    CHECK(connect(client,(void *)&local,sizeof(local))==0);
    socklen_t len=sizeof(peer);
    int server=accept4(listener,(void *)&peer,&len,SOCK_CLOEXEC);
    CHECK(server>=0 && len==sizeof(peer) && peer.sin_family==AF_INET &&
          peer.sin_port==source.sin_port && peer.sin_addr.s_addr==source.sin_addr.s_addr);
    char c;
    CHECK(close(listener)==0 && shutdown(client,SHUT_WR)==0 && read(server,&c,1)==0);
    CHECK(shutdown(server,SHUT_WR)==0 && read(client,&c,1)==0);
    CHECK(close(client)==0 && close(server)==0);
    printf("PROBE %s accepted=1 denied=%d bytes=0\n",argv[1],!stray);
    return 0;
}
