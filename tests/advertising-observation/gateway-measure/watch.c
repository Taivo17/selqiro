// Linux x86-64, disposable --network=none fixture only. Start our own
// fixed join program under observation. No attach, write or PID argument.
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <linux/audit.h>
#include <sched.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ptrace.h>
#include <sys/prctl.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <sys/un.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static int uid,omit;
static const char *fixture_join;
static pid_t root,probe;
static unsigned long long netns;
static unsigned sequence;
static void stop(int location) {
    // No syscall arguments, memory, payloads or raw errors in diagnostics.
    dprintf(2,"WATCH_STOP %d %d\n",uid,location);
    _exit(86);
}
#define REQUIRE(x) do { if(!(x)) stop(__LINE__+1000*__INCLUDE_LEVEL__); } while(0)
#include "watch_identity.h"

struct task {
    struct identity id;
    pid_t pid;
    int ended;
    long pending;
    int fd;
    const char *tag;
    unsigned value;
};
static struct task tasks[64];
static int total,live;
static struct task *find(pid_t pid) {
    for(int i=0;i<total;i++) if(tasks[i].pid==pid) return &tasks[i];
    return NULL;
}
static void add(pid_t pid) {
    REQUIRE(pid>1 && !find(pid) && total<64);
    struct identity id=task_identity(pid);
    if(total) REQUIRE(id.group==tasks[0].id.group);
    tasks[total++]=(struct task){.pid=pid,.id=id};
    ++live;
}

static void record(pid_t pid,const char *tag,unsigned value) {
    struct timespec t;
    REQUIRE(clock_gettime(CLOCK_MONOTONIC,&t)==0 && ++sequence<=8192);
    // Negative trials drop a real event. Never change the other sequence numbers.
    if((omit==1 && !strcmp(tag,"PROBE")) || (omit==2 && !strcmp(tag,"WIRE_CLOSE")) ||
       (omit==3 && !strcmp(tag,"DONE"))) return;
    struct task *task=find(pid);
    REQUIRE(task);
    unsigned long long child_birth=0;
    if(!strcmp(tag,"FORK") || !strcmp(tag,"THREAD")) {
        struct task *child=find((pid_t)value);
        REQUIRE(child && child->id.birth>=task->id.birth && child->id.group==task->id.group);
        child_birth=child->id.birth;
    }
    // EXIT and DONE refer to reaped tasks. Retain the immutable binding
    // captured before their first resume, never reopen a reused task id.
    char row[160];
    int n=snprintf(row,sizeof(row),"%u %llu %llu %d %d %llu %llu %llu %s %u\n",sequence,
        t.tv_sec*1000000000ull+t.tv_nsec,netns,uid,pid,task->id.birth,
        task->id.group,child_birth,tag,value);
    REQUIRE(n>0 && n<(int)sizeof(row) && write(2,row,n)==n);
}

#include "watch_fds.h"
#include "watch_policy.h"

static void resume(pid_t pid,int sig) {
    REQUIRE(ptrace(PTRACE_SYSCALL,pid,0,sig)==0);
}

static void event(struct task *task,int kind) {
    pid_t pid=task->pid;
    check_identity(pid,task->id);
    if(kind==PTRACE_EVENT_EXEC) {
        REQUIRE(pid==root && probe && find(probe)->ended);
        record(pid,"EXEC",0);
        return;
    }
    REQUIRE(kind==PTRACE_EVENT_FORK || kind==PTRACE_EVENT_CLONE || kind==PTRACE_EVENT_VFORK);
    unsigned long id;
    REQUIRE(ptrace(PTRACE_GETEVENTMSG,pid,0,&id)==0 && id>1 && id<=INT32_MAX);
    // The test allows exactly one child before join, then only Node threads.
    // Unknown process trees stop here, before the new task can run.
    if(kind==PTRACE_EVENT_FORK) {
        REQUIRE(pid==root && !probe);
        probe=(pid_t)id;
    } else REQUIRE(kind==PTRACE_EVENT_CLONE && probe && find(probe)->ended);
    add((pid_t)id);
    record(pid,kind==PTRACE_EVENT_FORK?"FORK":"THREAD",(unsigned)id);
    if(kind==PTRACE_EVENT_FORK) witness(probe);
}

static int supervise(void) {
    const unsigned options=PTRACE_O_TRACEFORK|PTRACE_O_TRACEVFORK|PTRACE_O_TRACECLONE|
        PTRACE_O_TRACEEXEC|PTRACE_O_TRACESYSGOOD|PTRACE_O_EXITKILL;
    int status,rc=-1;
    REQUIRE(waitpid(root,&status,0)==root && WIFSTOPPED(status) && WSTOPSIG(status)==SIGSTOP);
    REQUIRE(ptrace(PTRACE_SETOPTIONS,root,0,options)==0);
    add(root);
    record(root,"START",0);
    witness(root);
    resume(root,0);
    // An auto-attached task's initial SIGSTOP can precede its parent's event.
    // Keep it stopped until its parent edge has been accounted for.
    pid_t early[64]={0};
    int waiting=0;
    while(live) {
        pid_t pid=waitpid(-1,&status,__WALL);
        if(pid<0 && errno==EINTR) continue;
        REQUIRE(pid>1);
        struct task *t=find(pid);
        if(!t) {
            REQUIRE(WIFSTOPPED(status) && WSTOPSIG(status)==SIGSTOP && waiting<64);
            early[waiting++]=pid;
            continue;
        }
        REQUIRE(!t->ended);
        if(WIFEXITED(status) || WIFSIGNALED(status)) {
            int code=WIFEXITED(status)?WEXITSTATUS(status):128+WTERMSIG(status);
            REQUIRE(!t->pending || code==137);
            record(pid,"EXIT",code);
            t->ended=1;
            --live;
            if(pid==root) rc=code;
            continue;
        }
        REQUIRE(WIFSTOPPED(status));
        int sig=WSTOPSIG(status);
        if(sig==(SIGTRAP|0x80)) {
            struct __ptrace_syscall_info info={0};
            long size=ptrace(PTRACE_GET_SYSCALL_INFO,pid,sizeof(info),&info);
            REQUIRE(size>=24 && info.arch==AUDIT_ARCH_X86_64);
            if(info.op==PTRACE_SYSCALL_INFO_ENTRY) {
                REQUIRE(size>=80 && !t->pending);
                int proceed=enter(t,&info);
                // The task is still stopped. A missing or changed identity
                // cannot reach the kernel dispatch of a tracked operation.
                if(t->pending) check_identity(pid,t->id);
                if(!proceed) {
                    // Unexpected probe: terminate at entry, before dispatch.
                    REQUIRE(pid==probe && kill(pid,SIGKILL)==0);
                    continue;
                }
            } else {
                REQUIRE(size>=33 && info.op==PTRACE_SYSCALL_INFO_EXIT);
                if(t->pending) {
                    check_identity(pid,t->id);
                    leave(t,info.exit.rval);
                }
            }
            sig=0;
        } else if(sig==SIGTRAP && (status>>16)) {
            event(t,status>>16);
            for(int i=waiting-1;i>=0;i--) if(find(early[i])) {
                resume(early[i],0);
                early[i]=early[--waiting];
            }
            sig=0;
        } else if(sig==SIGSTOP && pid!=root) {
            sig=0;
        } else REQUIRE(sig!=SIGTRAP && sig!=SIGSTOP);
        resume(pid,sig);
    }
    REQUIRE(waiting==0 && rc>=0 && waitpid(-1,&status,__WALL|WNOHANG)==-1 && errno==ECHILD);
    record(root,"DONE",total);
    return rc;
}

// A child under each role's actual UID tests a live denied loopback target.
// It exits before join and cannot inherit any of the later role channels.
static void launch(int extra) {
    int sink=open("/dev/null",O_WRONLY|O_CLOEXEC);
    if(sink!=3 || dup2(sink,2)!=2 || close(sink) ||
       ptrace(PTRACE_TRACEME,0,0,0) || raise(SIGSTOP)) _exit(81);
    pid_t c=fork();
    if(c<0) _exit(82);
    if(c==0) {
        child_access();
        const struct sockaddr_in addr={.sin_family=AF_INET,.sin_port=htons(18443),
                                       .sin_addr.s_addr=htonl(0x7f000002)};
        int fd=socket(AF_INET,SOCK_STREAM|SOCK_CLOEXEC,0);
        if(fd<0 || connect(fd,(void *)&addr,sizeof(addr))!=-1 || errno!=EACCES) _exit(83);
        if(extra) {
            (void)connect(fd,(void *)&addr,sizeof(addr));
            _exit(84);
        }
        _exit(close(fd)?85:0);
    }
    int status;
    if(waitpid(c,&status,0)!=c || status || extra) _exit(87);
    char path[40];
    snprintf(path,sizeof(path),"/roles/%d/join",uid);
    const char *join=fixture_join?fixture_join:path;
    execl(join,join,(char *)NULL);
    _exit(88);
}

int main(int argc,char **argv) {
    uid=(int)getuid();
    REQUIRE(uid>=12001 && uid<=12004 && getgid()==(unsigned)uid &&
            prctl(PR_GET_NO_NEW_PRIVS,0,0,0,0)==1 && argc==2);
    REQUIRE(inherited(getpid())==CLEAN);
    if(!strcmp(argv[1],"inheritance")) return controls();
    int extra=uid==12004 && !strcmp(argv[1],"duplicate");
    omit=uid==12003 && !strcmp(argv[1],"omit");
    if(uid==12003 && !strcmp(argv[1],"omit_close")) omit=2;
    if(uid==12004 && !strcmp(argv[1],"omit_end")) omit=3;
    // Only the gateway can select a rejection fixture or the direct control.
    // These are fixed, read-only artifacts. The observer policy is unchanged.
    if(uid==12003) {
        if(!strcmp(argv[1],"missing_guard")) fixture_join="/roles/12003/join_missing_guard";
        if(!strcmp(argv[1],"bad_env")) fixture_join="/roles/12003/join_bad_env";
        if(!strcmp(argv[1],"failed_check")) fixture_join="/roles/12003/join_failed_check";
        if(!strcmp(argv[1],"final_direct")) fixture_join="/roles/12003/join_final_direct";
    }
    REQUIRE(extra || omit || fixture_join || !strcmp(argv[1],"watch"));
    struct stat ns;
    REQUIRE(stat("/proc/self/ns/net",&ns)==0 && ns.st_ino);
    netns=ns.st_ino;
    alarm(85);
    root=fork();
    if(root==0) launch(extra);
    REQUIRE(root>1);
    // The join process creates the application channels after this fork.
    return supervise();
}
