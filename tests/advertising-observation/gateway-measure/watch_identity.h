// Fixed Linux fixture, private cgroup v2 namespace. No command names, paths
// or raw /proc fields are copied to the private event stream.
#include <linux/magic.h>
#include <sys/vfs.h>

struct identity {
    unsigned long long birth;
    unsigned long long group;
};

static void proc_field(pid_t tid,const char *name,char *data,size_t size) {
    char path[64];
    int n=snprintf(path,sizeof(path),"/proc/%d/%s",tid,name);
    REQUIRE(tid>1 && n>0 && n<(int)sizeof(path));
    int fd=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
    REQUIRE(fd>=0);
    ssize_t used=read(fd,data,size-1);
    char extra;
    REQUIRE(used>0 && (size_t)used<size-1 && data[used-1]=='\n' &&
            !memchr(data,0,(size_t)used) && read(fd,&extra,1)==0 && close(fd)==0);
    data[used]=0;
}

static unsigned long long birth_tick(const char *data,pid_t tid) {
    // Field 2 (comm) may contain spaces and closing parentheses. Locate
    // the final ')' first, then advance from state (3) to starttime (22).
    char prefix[32];
    int n=snprintf(prefix,sizeof(prefix),"%d (",tid);
    REQUIRE(n>0 && n<(int)sizeof(prefix) && !strncmp(data,prefix,(size_t)n));
    const char *p=strrchr(data,')');
    REQUIRE(p && p[1]==' ' && p[2] && p[3]==' ');
    p+=2;
    for(int field=3;field<22;++field) {
        const char *next=strchr(p,' ');
        REQUIRE(next && next>p);
        p=next+1;
    }
    REQUIRE(*p>='1' && *p<='9');
    char *end;
    errno=0;
    unsigned long long ticks=strtoull(p,&end,10);
    REQUIRE(!errno && ticks && end>p && *end==' ');
    return ticks;
}

static unsigned long long group_inode(void) {
    struct statfs fs;
    struct stat st;
    REQUIRE(statfs("/sys/fs/cgroup",&fs)==0 && fs.f_type==CGROUP2_SUPER_MAGIC);
    REQUIRE(stat("/sys/fs/cgroup",&st)==0 && S_ISDIR(st.st_mode) && st.st_ino);
    return st.st_ino;
}

static struct identity task_identity(pid_t tid) {
    char data[4096];
    proc_field(tid,"stat",data,sizeof(data));
    unsigned long long birth=birth_tick(data,tid);
    // The target has its own private namespace. Its only accepted membership
    // is the mounted root, never a sibling, ancestor or nested group.
    proc_field(tid,"cgroup",data,sizeof(data));
    REQUIRE(!strcmp(data,"0::/\n"));
    return (struct identity){.birth=birth,.group=group_inode()};
}

static void check_identity(pid_t tid,struct identity original) {
    struct identity current=task_identity(tid);
    REQUIRE(original.birth==current.birth && original.group==current.group);
}
