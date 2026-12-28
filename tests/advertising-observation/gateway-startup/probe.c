// Test-only verifier. Docker sets the identity before the first executable.
// Build as a launcher and as a tiny Node-API check for the locked roles.
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <stddef.h>
#include <stdlib.h>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>

#define KEY "/tmp/key-owner/test.pem"
#define DATA "/tmp/db-owner/data"
#define ENDPOINT "/tmp/db-owner/.s.PGSQL.5432"
#define CHECK(expr, code) do { if (!(expr)) _exit(code); } while (0)
#define DENIED(expr,err,code) do { errno=0; CHECK((expr)==-1 && errno==(err),code); } while (0)
#define LINE(s) CHECK(write(1,s "\n",sizeof(s))==(ssize_t)sizeof(s),59)

static void files(int expected) {
    DENIED(open(KEY, O_RDONLY | O_NOFOLLOW), expected, 41);
    DENIED(open(DATA, O_DIRECTORY | O_RDONLY | O_NOFOLLOW), expected, 42);
    DENIED(open(DATA "/PG_VERSION", O_RDONLY | O_NOFOLLOW), expected, 43);
}

#ifdef POST_LOCK
// Load before installing the existing filters. No open, dlopen or logging
// library is needed after lock. Even the analyzer can write only to stdout.
typedef void *handle;
extern int napi_create_function(handle,const char *,size_t,handle (*)(handle,handle),void *,handle *);
static handle finish(handle env, handle info) {
    (void)env; (void)info;
    files(EPERM);
    DENIED(open("worker.cjs", O_RDONLY), EPERM, 45);
    DENIED(socket(AF_UNIX,SOCK_STREAM,0), EPERM, 46);
    LINE("POST files=EPERM unix=EPERM");
    _exit(0);
}
handle napi_register_module_v1(handle env, handle exports) {
    (void)exports;
    handle out;
    CHECK(napi_create_function(env,"after",5,finish,NULL,&out)==0,47);
    return out;
}
#else
#include <dirent.h>
#include <stdio.h>
#include <string.h>
#include <sys/prctl.h>
#include <linux/capability.h>

#define STR0(x) #x
#define STR(x) STR0(x)
#define ROLE_DIR "/roles/" STR(ROLE)
#define NODE "/usr/local/bin/node"

static void identity(void) {
    uid_t u,e,s;
    gid_t g,h,t,groups[8];
    CHECK(getresuid(&u,&e,&s)==0 && u==ROLE && e==ROLE && s==ROLE,31);
    CHECK(getresgid(&g,&h,&t)==0 && g==ROLE && h==ROLE && t==ROLE,32);
    int n=getgroups(8,groups);
    CHECK(n>=0,33);
    for (int i=0;i<n;++i) CHECK(groups[i]==ROLE,33);
    CHECK(prctl(PR_GET_NO_NEW_PRIVS,0,0,0,0)==1,34);
    FILE *status=fopen("/proc/self/status","r");
    CHECK(status,35);
    char line[256];
    int caps=0;
    while (fgets(line,sizeof(line),status)) {
        if (strncmp(line,"Cap",3)!=0) continue;
        char *p=strchr(line,':'), *end;
        CHECK(p && strtoul(p+1,&end,16)==0 && end>p+1 && *end=='\n',35);
        ++caps;
    }
    CHECK(caps==5 && !ferror(status) && fclose(status)==0,35);
    DIR *fds=opendir("/proc/self/fd");
    CHECK(fds,36);
    errno=0;
    struct dirent *entry;
    while ((entry=readdir(fds))) {
        if (entry->d_name[0]=='.') continue;
        int fd=atoi(entry->d_name);
        CHECK(fd<=2 || fd==dirfd(fds),36);
    }
    CHECK(errno==0 && closedir(fds)==0,36);
}

int main(void) {
    identity();
    CHECK(chdir(ROLE_DIR)==0,37);
    int fd=open("worker.cjs",O_RDONLY | O_NOFOLLOW);
    char byte;
    CHECK(fd>=0 && read(fd,&byte,1)==1 && close(fd)==0,38);
    for (int i=12001;i<=12004;i++) {
        char other[64];
        if (i==ROLE) continue;
        CHECK(snprintf(other,sizeof(other),"/roles/%d/worker.cjs",i)>0,39);
        DENIED(open(other,O_RDONLY),EACCES,39);
    }
    files(EACCES);
    const struct sockaddr_un db={.sun_family=AF_UNIX,.sun_path=ENDPOINT};
    int sock=socket(AF_UNIX,SOCK_STREAM | SOCK_CLOEXEC,0);
    CHECK(sock>=0,48);
    DENIED(connect(sock,(const struct sockaddr *)&db,sizeof(db)),EACCES,49);
    CHECK(close(sock)==0,50);
    LINE("PRE uid=" STR(ROLE) " gid=" STR(ROLE) " extra_fds=0 peers=3 files=EACCES unix=EACCES");
    char *env[]={"LANG=C","TZ=UTC",NULL};
#if ROLE == 12002
    char *args[]={ROLE_DIR "/guard","--permission","--allow-fs-read=" ROLE_DIR "/worker.cjs",
                  "--allow-fs-read=" ROLE_DIR "/worker.cjs",ROLE_DIR "/worker.cjs","18443",NULL};
#else
    char *args[]={NODE,"--jitless","--single-threaded","--min-semi-space-size=16",
                  "--max-semi-space-size=16",ROLE_DIR "/worker.cjs",NULL};
#endif
    execve(args[0],args,env);
    return 51;
}
#endif
