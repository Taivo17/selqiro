// Private policy of watch.c. All checks apply only to the fixed Linux fixture.
// Only inspect endpoint metadata and the fd in the opener's one control
// message. Never read a payload, an iovec, or any locked worker's memory.
static unsigned attempt,probe_count;
static int client_fd=-1,wire=-1,lock_seen,db_checked,rights;
static unsigned channel;
static const unsigned ports[]={18443,443,5432,6543,53,80,18443,18443};
static const uint32_t hosts[]={0x7f000002,0x7f000001,0x7f000001,0x7f000001,
                               0x7f000001,0xa9fe4d4d,0xa9fe4d4d,0x7f000001};

static void metadata(pid_t pid,uintptr_t at,void *dst,size_t size) {
    REQUIRE(at && size && size<=sizeof(struct sockaddr_un));
    for(size_t off=0;off<size;off+=sizeof(long)) {
        errno=0;
        long word=ptrace(PTRACE_PEEKDATA,pid,at+off,0);
        REQUIRE(errno==0);
        size_t n=size-off;
        memcpy((char *)dst+off,&word,n<sizeof(word)?n:sizeof(word));
    }
}
static void check_rights(pid_t pid,uintptr_t at) {
    struct msghdr m;
    metadata(pid,at,&m,sizeof(m));
    union { struct cmsghdr align; unsigned char bytes[CMSG_SPACE(sizeof(int))]; } buf={0};
    REQUIRE(!m.msg_name && m.msg_namelen==0 &&
            (m.msg_controllen==sizeof(buf.bytes) || m.msg_controllen==CMSG_LEN(sizeof(int))));
    metadata(pid,(uintptr_t)m.msg_control,buf.bytes,m.msg_controllen);
    struct cmsghdr *c=&buf.align;
    int passed;
    REQUIRE(c->cmsg_level==SOL_SOCKET && c->cmsg_type==SCM_RIGHTS &&
            c->cmsg_len==CMSG_LEN(sizeof(passed)));
    memcpy(&passed,CMSG_DATA(c),sizeof(passed));
    REQUIRE(client_fd>=3 && passed==client_fd);
}

static int address(struct task *t,uintptr_t at,unsigned length) {
    int bind_call=t->pending==SYS_bind+1;
    REQUIRE(t->fd>=0 && length>=2 && length<=sizeof(struct sockaddr_un));
    union { struct sockaddr_un local; struct sockaddr_in ip; } a={0};
    metadata(t->pid,at,&a,length);
    if(a.local.sun_family==AF_INET) {
        REQUIRE(!bind_call && length==sizeof(a.ip));
        uint32_t ip=ntohl(a.ip.sin_addr.s_addr);
        unsigned port=ntohs(a.ip.sin_port);
        if(t->pid==probe) {
            REQUIRE(ip==hosts[0] && port==ports[0]);
            if(probe_count++) {
                check_identity(probe,t->id);
                record(probe,"UNEXPECTED",probe_count);
                t->pending=0;
                return 0;
            }
            t->tag="PROBE";
        } else {
            REQUIRE(uid==12002 && lock_seen && attempt<8 &&
                    hosts[attempt]==ip && ports[attempt]==port);
            t->tag=attempt==7?"ALLOW":"DENY";
            t->value=++attempt;
        }
        return 1;
    }
    REQUIRE(t->pid==root && !lock_seen && a.local.sun_family==AF_UNIX);
    if(!db_checked) {
        const char db[]="/tmp/db-owner/.s.PGSQL.5432";
        REQUIRE(!bind_call && length==sizeof(a.local) && !memcmp(a.local.sun_path,db,sizeof(db)));
        t->tag="DB";
        return 1;
    }
    static const char *names[]={"fixture-open","fixture-pass","fixture-html"};
    unsigned pos=uid==12001?channel:uid==12002?0:uid==12003?channel+1:2;
    REQUIRE(pos<3 && channel<(uid==12001 || uid==12003 ? 2u:1u));
    REQUIRE(bind_call==(uid==12001 || (uid==12003 && channel==1)));
    size_t n=strlen(names[pos]);
    REQUIRE(length==3+n && !a.local.sun_path[0] && !memcmp(a.local.sun_path+1,names[pos],n));
    t->tag=bind_call?"BIND":"IPC";
    t->value=pos+1;
    return 1;
}

// Mark calls for pairing with their kernel return. Unexpected destinations
// fail on entry, including calls whose eventual result would be a denial.
static int enter(struct task *t,const struct __ptrace_syscall_info *info) {
    const uint64_t *a=info->entry.args;
    long nr=info->entry.nr;
    REQUIRE(nr>=0 && nr<0x40000000);
    if(nr==SYS_clone || nr==SYS_clone3) {
        uint64_t flags=a[0];
        if(nr==SYS_clone3) metadata(t->pid,a[0],&flags,sizeof(flags));
        REQUIRE(!(flags&(CLONE_UNTRACED|CLONE_NEWNET|CLONE_NEWCGROUP)));
        if(probe) REQUIRE((flags&(CLONE_THREAD|CLONE_FILES))==(CLONE_THREAD|CLONE_FILES));
        return 1;
    }
    REQUIRE(nr!=SYS_setns && nr!=SYS_unshare && nr!=SYS_io_uring_enter &&
            nr!=SYS_io_uring_register && nr!=SYS_pidfd_getfd);
    if(nr==SYS_seccomp && a[0]==1) lock_seen=1;
    int fd=(int)a[0];
    if(nr==SYS_close && fd==wire && wire>=0) {
        t->tag="WIRE_CLOSE";
    } else if(nr==SYS_read || nr==SYS_write) {
        if(wire<0 || fd!=wire) return 1;
        t->tag=nr==SYS_read?"WIRE_RX":"WIRE_TX";
    } else if(nr==SYS_getsockopt && a[1]==SOL_SOCKET && a[2]==SO_COOKIE) {
        REQUIRE(fd>=5 && (uid==12001 || uid==12003));
        t->tag="COOKIE";
    } else if(nr==SYS_io_uring_setup) {
        t->tag="RING";
    } else {
        if((nr<SYS_socket || nr>SYS_getsockopt) && nr!=SYS_accept4 &&
           nr!=SYS_recvmmsg && nr!=SYS_sendmmsg) return 1;
        // The socket setup and endpoint metadata calls cannot make connections.
        if(nr==SYS_getsockopt || nr==SYS_getpeername || nr==SYS_getsockname ||
           nr==SYS_setsockopt || nr==SYS_shutdown) return 1;
        REQUIRE(t->pid==root || t->pid==probe);
        if(t->pid==probe) REQUIRE(nr==SYS_socket || nr==SYS_connect);
        if(fd==-1 && (nr==SYS_connect || nr==SYS_bind || nr==SYS_listen ||
                      nr==SYS_sendmsg || nr==SYS_recvmsg)) {
            REQUIRE(lock_seen && (uid==12001 || uid==12003) && !a[1] &&
                    (nr==SYS_listen || !a[2]));
            t->tag="GUARD";
            t->value=(unsigned)nr;
        } else if(nr==SYS_socket) {
            int type=(int)a[1]&~(SOCK_NONBLOCK|SOCK_CLOEXEC);
            if(t->pid==probe) {
                REQUIRE(fd==AF_INET && type==SOCK_STREAM && !probe_count);
                t->tag="CHILD_TCP";
            } else if(fd==AF_UNIX && type==SOCK_STREAM) t->tag="LOCAL";
            else if(fd==AF_INET && type==SOCK_STREAM) t->tag="TCP";
            else if(fd==AF_INET && type==SOCK_DGRAM) t->tag="UDP";
            else if(fd==AF_INET6 && type==SOCK_STREAM) t->tag="V_SIX";
            else stop(__LINE__);
        } else if(nr==SYS_connect || nr==SYS_bind) {
            t->pending=nr+1;
            t->fd=fd;
            return address(t,a[1],(unsigned)a[2]);
        } else if(nr==SYS_listen || nr==SYS_accept4) {
            REQUIRE(!lock_seen && (uid==12001 || uid==12003) && channel>0);
            t->tag=nr==SYS_listen?"LISTEN":"ACCEPT";
        } else if(nr==SYS_sendmsg) {
            REQUIRE(!rights++ && ((uid==12002 && fd==3) || (uid==12001 && fd==4)));
            if(uid==12002) check_rights(t->pid,a[1]);
            t->tag="SEND";
        } else if(nr==SYS_recvmsg) {
            REQUIRE(fd==3 && (uid==12001 || uid==12002 || uid==12003));
            t->tag=uid==12003?"RECEIVE":"CONTROL";
        } else stop(__LINE__);
    }
    t->pending=nr+1;  // read is syscall 0
    t->fd=fd;
    return 1;
}

static void leave(struct task *t,long rc) {
    const char *tag=t->tag;
    unsigned value=t->value;
    if(!strcmp(tag,"PROBE")) {
        REQUIRE(rc==-EACCES);
        value=EACCES;
    } else if(!strcmp(tag,"DB")) {
        REQUIRE(rc==-EACCES);
        db_checked=1;
    } else if(!strcmp(tag,"DENY")) {
        REQUIRE(rc==-EACCES);
    } else if(!strcmp(tag,"ALLOW")) {
        REQUIRE(rc==0 || rc==-EINPROGRESS);
        client_fd=t->fd;
    } else if(!strcmp(tag,"GUARD") || !strcmp(tag,"RING")) {
        REQUIRE(rc==-EPERM || (!strcmp(tag,"RING") && rc==-ENOSYS));
    } else if(!strcmp(tag,"BIND") || !strcmp(tag,"IPC")) {
        if(!rc) ++channel;
        else {
            REQUIRE(!strcmp(tag,"IPC") && rc==-ECONNREFUSED);
            tag="RETRY";
        }
    } else if(!strcmp(tag,"SEND")) {
        REQUIRE(uid==12001 ? rc==1:rc>0);
        value=t->fd;
    } else if(!strcmp(tag,"RECEIVE")) {
        REQUIRE(rc==1 || rc==0);
        value=(unsigned)rc;
    } else if(!strcmp(tag,"CONTROL")) {
        REQUIRE(rc>=0 || rc==-EAGAIN || rc==-ECONNRESET);
        value=rc>0;
    } else if(!strcmp(tag,"COOKIE")) {
        REQUIRE(!rc);
        if(uid==12003) wire=t->fd;
    } else if(!strcmp(tag,"WIRE_CLOSE")) {
        REQUIRE(rc==0 && wire==t->fd);
        wire=-1;
        record(t->pid,tag,0);
        tag="WIRE_END";
    } else if(!strncmp(tag,"WIRE_",5)) {
        REQUIRE(rc>=0 || rc==-EAGAIN);
        if(rc<=0) tag=NULL;
        else value=(unsigned)rc;
    } else {
        REQUIRE(rc>=0 || rc==-EPERM);
        value=rc<0?EPERM:0;
    }
    if(tag) record(t->pid,tag,value);
    t->pending=0;
    t->value=0;
    t->tag=NULL;
}
