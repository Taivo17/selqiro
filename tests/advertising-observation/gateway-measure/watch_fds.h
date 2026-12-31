// Only our own stopped fixture tasks. Compare kernel objects, never read
// payloads or export names, descriptor numbers, inode numbers or identities.
#include <dirent.h>

enum inventory { CLEAN, EXTRA_FILE, EXTRA_SOCKET, OTHER };

static int same_object(struct stat a,struct stat b) {
    return a.st_dev==b.st_dev && a.st_ino==b.st_ino && a.st_rdev==b.st_rdev;
}

static enum inventory inherited(pid_t pid) {
    struct stat expected[3];
    REQUIRE(fstat(0,&expected[0])==0 && S_ISFIFO(expected[0].st_mode));
    REQUIRE(fstat(1,&expected[1])==0 && S_ISFIFO(expected[1].st_mode));
    REQUIRE(!same_object(expected[0],expected[1]));
    int parent=pid==getpid();
    if(parent) {
        REQUIRE(fstat(2,&expected[2])==0 && S_ISFIFO(expected[2].st_mode));
        REQUIRE(!same_object(expected[0],expected[2]) && !same_object(expected[1],expected[2]));
    } else REQUIRE(stat("/dev/null",&expected[2])==0 && S_ISCHR(expected[2].st_mode));
    char path[64];
    int n=snprintf(path,sizeof(path),"/proc/%d/fd",pid);
    REQUIRE(pid>1 && n>0 && n<(int)sizeof(path));
    DIR *dir=opendir(path);
    REQUIRE(dir && dirfd(dir)>=0);
    unsigned seen=0;
    enum inventory result=CLEAN;
    for(;;) {
        errno=0;
        struct dirent *entry=readdir(dir);
        if(!entry) { REQUIRE(!errno); break; }
        const char *name=entry->d_name;
        if(!strcmp(name,".") || !strcmp(name,"..")) continue;
        char *end;
        long fd=strtol(name,&end,10);
        REQUIRE(!errno && end>name && !*end && fd>=0 && fd<=INT32_MAX);
        // Only a self-scan creates a descriptor in the inventory it reads.
        if(parent && fd==dirfd(dir)) continue;
        struct stat st;
        REQUIRE(fstatat(dirfd(dir),name,&st,0)==0);
        if(fd<3) {
            REQUIRE(!(seen&(1u<<fd)) && same_object(st,expected[fd]));
            seen|=1u<<fd;
        } else if(result!=CLEAN) result=OTHER;
        else if(S_ISREG(st.st_mode)) result=EXTRA_FILE;
        else if(S_ISSOCK(st.st_mode)) result=EXTRA_SOCKET;
        else result=OTHER;
    }
    REQUIRE(closedir(dir)==0 && seen==7);
    return result;
}

static void witness(pid_t pid) {
    struct task *task=find(pid);
    REQUIRE(task && !task->ended);
    check_identity(pid,task->id);
    REQUIRE(inherited(pid)==CLEAN);
    check_identity(pid,task->id);
    record(pid,"INHERIT",0);
}

static void child_access(void) {
    const char *paths[]={"/tmp/key-owner/test.pem","/tmp/db-owner/data",
                         "/tmp/db-owner/data/PG_VERSION"};
    for(unsigned i=0;i<sizeof(paths)/sizeof(paths[0]);i++) {
        if(open(paths[i],O_RDONLY|O_NOFOLLOW|O_CLOEXEC)!=-1 || errno!=EACCES) _exit(89);
    }
    if(access("/tmp/db-owner/.s.PGSQL.5432",W_OK)!=-1 || errno!=EACCES) _exit(90);
}

// Separate, grantless controls. No role, credential, database connection or
// network packet. Even a descriptor marked close-on-exec survives fork.
static void control(enum inventory expected) {
    int pair[2]={-1,-1};
    if(expected==EXTRA_FILE) {
        pair[0]=open("/opt/watch",O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
        REQUIRE(pair[0]==3);
    } else if(expected==EXTRA_SOCKET) {
        REQUIRE(socketpair(AF_UNIX,SOCK_STREAM|SOCK_CLOEXEC,0,pair)==0 && pair[0]==3);
    }
    pid_t pid=fork();
    if(pid==0) {
        if(pair[1]>=0 && close(pair[1])) _exit(91);
        int sink=open("/dev/null",O_WRONLY|O_CLOEXEC);
        if(sink<3 || dup2(sink,2)!=2 || close(sink) || raise(SIGSTOP)) _exit(92);
        _exit(0);
    }
    REQUIRE(pid>1);
    int status;
    REQUIRE(waitpid(pid,&status,WUNTRACED)==pid && WIFSTOPPED(status) && WSTOPSIG(status)==SIGSTOP);
    enum inventory result=inherited(pid);
    REQUIRE(kill(pid,SIGCONT)==0 && waitpid(pid,&status,0)==pid && status==0);
    for(int i=0;i<2;i++) if(pair[i]>=0) REQUIRE(close(pair[i])==0);
    REQUIRE(result==expected);
}

static int controls(void) {
    alarm(10);
    control(CLEAN);
    control(EXTRA_FILE);
    control(EXTRA_SOCKET);
    return puts("INHERIT_CONTROL clean=1 file=1 socket=1")<0;
}
