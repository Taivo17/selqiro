// Non-root role launcher. Reuse the startup fixture's identity, fd and
// private file probes. Only the fixed, credential-checked channels differ.
#define main prior_standalone_entry
#include "../gateway-startup/probe.c"
#undef main
#include <sys/stat.h>
#include <time.h>

static void preflight(void) {
    identity();
    CHECK(chdir(ROLE_DIR)==0,37);
    for(int u=12001;u<=12004;u++) {
        char file[64];
        CHECK(snprintf(file,sizeof(file),"/roles/%d/worker.cjs",u)>0,38);
        if(u==ROLE) {
            int fd=open(file,O_RDONLY|O_NOFOLLOW);
            CHECK(fd>=0 && close(fd)==0,38);
        } else DENIED(open(file,O_RDONLY|O_NOFOLLOW),EACCES,39);
    }
    files(EACCES);
    const struct sockaddr_un db={.sun_family=AF_UNIX,.sun_path=ENDPOINT};
    int s=socket(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0);
    CHECK(s>=0,48);
    DENIED(connect(s,(const struct sockaddr *)&db,sizeof(db)),EACCES,49);
    CHECK(close(s)==0,50);
    LINE("PRE uid=" STR(ROLE) " gid=" STR(ROLE) " extra_fds=0 peers=3 files=EACCES unix=EACCES");
}

// Abstract sockets exist only in this container's network namespace. A
// wrong UID/GID on either end aborts before any permissions are requested.
static int channel(const char *label,int server,int peer) {
    struct sockaddr_un a={.sun_family=AF_UNIX};
    size_t n=strlen(label);
    CHECK(n>0 && n<sizeof(a.sun_path)-1,60);
    memcpy(a.sun_path+1,label,n);
    socklen_t len=(socklen_t)(offsetof(struct sockaddr_un,sun_path)+1+n);
    int s=socket(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0);
    CHECK(s>=0,60);
    if(server) {
        CHECK(bind(s,(struct sockaddr *)&a,len)==0 && listen(s,1)==0,61);
        int conn=accept4(s,NULL,NULL,SOCK_CLOEXEC);
        CHECK(conn>=0 && close(s)==0,62);
        s=conn;
    } else {
        for(int i=0;connect(s,(struct sockaddr *)&a,len)!=0;i++) {
            CHECK(i<500 && errno==ECONNREFUSED,63);
            CHECK(close(s)==0,63);
            usleep(20000);
            s=socket(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0);
            CHECK(s>=0,63);
        }
    }
    struct ucred who;
    len=sizeof(who);
    CHECK(getsockopt(s,SOL_SOCKET,SO_PEERCRED,&who,&len)==0 && len==sizeof(who)
          && who.pid>1 && who.uid==(uid_t)peer && who.gid==(gid_t)peer,64);
    int saved=fcntl(s,F_DUPFD_CLOEXEC,10);
    CHECK(saved>=10 && close(s)==0,65);
    return saved;
}
static void attach(int s,int fd) { CHECK(dup2(s,fd)==fd,66); }

int main(void) {
    preflight();
    alarm(70);
#if ROLE == 12001
    int a=channel("fixture-open",1,12002);
    int b=channel("fixture-pass",1,12003);
    attach(a,3); attach(b,4);
#elif ROLE == 12002
    int a=channel("fixture-open",0,12001);
    attach(a,3);
#elif ROLE == 12003
    int a=channel("fixture-pass",0,12001);
    int b=channel("fixture-html",1,12004);
    attach(a,3); attach(b,4);
#elif ROLE == 12004
    int a=channel("fixture-html",0,12003);
    attach(a,0); attach(a,1);
#else
#error role
#endif
    CHECK(close(a)==0,66);
#if ROLE == 12001 || ROLE == 12003
    CHECK(close(b)==0,66);
#endif
    files(EACCES);
    char *env[]={"LANG=C","TZ=UTC",
#if ROLE == 12001 || ROLE == 12002
       "NODE_CHANNEL_FD=3","NODE_CHANNEL_SERIALIZATION_MODE=json",
#endif
       NULL};
#if ROLE == 12002
    char *args[]={ROLE_DIR "/guard","--permission","--allow-fs-read=" ROLE_DIR "/worker.cjs",
                  "--allow-fs-read=" ROLE_DIR "/worker.cjs",ROLE_DIR "/worker.cjs","18443",NULL};
#elif ROLE == 12004
    char *args[]={NODE,"--permission","--allow-addons","--allow-fs-read=" ROLE_DIR,
                  "--jitless","--single-threaded",ROLE_DIR "/worker.cjs",NULL};
#else
    char *args[]={NODE,"--jitless","--single-threaded","--min-semi-space-size=16",
       "--max-semi-space-size=16",ROLE_DIR "/worker.cjs",NULL};
#endif
    execve(args[0],args,env);
    return 67;
}
