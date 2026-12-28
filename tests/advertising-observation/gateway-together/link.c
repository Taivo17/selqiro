// Test-only, synchronous Node-API. Authenticate the fixed peers at launch.
// The broker transmits one connected loopback stream to the locked gateway.
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>
typedef void *val;
extern int napi_create_function(val,const char *,size_t,val (*)(val,val),void *,val *);
extern int napi_get_cb_info(val,val,size_t *,val *,val *,void **);
extern int napi_get_value_int32(val,val,int32_t *);
extern int napi_create_int32(val,int32_t,val *);
extern int napi_set_named_property(val,val,const char *,val);

#define ASSERT(expr) do { if(!(expr)) _exit(75); } while(0)
static val number(val env,int n) {
    val result;
    ASSERT(napi_create_int32(env,n,&result)==0);
    return result;
}
static val verify(val env,val info) {
    (void)info;
    ASSERT(open("/tmp/key-owner/test.pem",O_RDONLY)==-1 && errno==EPERM);
    ASSERT(open("/tmp/db-owner/data",O_RDONLY|O_DIRECTORY)==-1 && errno==EPERM);
    ASSERT(open("/tmp/db-owner/data/PG_VERSION",O_RDONLY)==-1 && errno==EPERM);
    ASSERT(open("worker.cjs",O_RDONLY)==-1 && errno==EPERM);
    ASSERT(socket(AF_UNIX,SOCK_STREAM,0)==-1 && errno==EPERM);
    ASSERT(socket(AF_INET,SOCK_STREAM,0)==-1 && errno==EPERM);
    return number(env,1);
}

#if ROLE == 12001 || ROLE == 12003
static void endpoint(int fd) {
    int type;
    socklen_t len=sizeof(type);
    ASSERT(fd>=5 && getsockopt(fd,SOL_SOCKET,SO_TYPE,&type,&len)==0 && type==SOCK_STREAM);
    struct sockaddr_in addr;
    len=sizeof(addr);
    ASSERT(getpeername(fd,(struct sockaddr *)&addr,&len)==0 && len==sizeof(addr));
    ASSERT(addr.sin_family==AF_INET && addr.sin_addr.s_addr==htonl(INADDR_LOOPBACK)
        && addr.sin_port==htons(18443));
}
static val transfer(val env,val info) {
    static int used;
    ASSERT(used++==0);
    int32_t fd=-1;
    char tag='T';
    struct iovec payload={.iov_base=&tag,.iov_len=1};
    union { struct cmsghdr align; char bytes[CMSG_SPACE(sizeof(int))]; } control={0};
    struct msghdr msg={.msg_iov=&payload,.msg_iovlen=1,
                        .msg_control=control.bytes,.msg_controllen=sizeof(control.bytes)};
#if ROLE == 12001
    size_t count=1;
    val arg;
    ASSERT(napi_get_cb_info(env,info,&count,&arg,NULL,NULL)==0 && count==1);
    ASSERT(napi_get_value_int32(env,arg,&fd)==0);
    endpoint(fd);
    struct cmsghdr *c=CMSG_FIRSTHDR(&msg);
    ASSERT(c!=NULL);
    c->cmsg_level=SOL_SOCKET;
    c->cmsg_type=SCM_RIGHTS;
    c->cmsg_len=CMSG_LEN(sizeof(fd));
    memcpy(CMSG_DATA(c),&fd,sizeof(fd));
    ASSERT(sendmsg(4,&msg,MSG_NOSIGNAL)==1);
    return number(env,1);
#else
    (void)info;
    ASSERT(recvmsg(3,&msg,MSG_CMSG_CLOEXEC)==1 && tag=='T');
    ASSERT(!(msg.msg_flags&(MSG_CTRUNC|MSG_TRUNC)));
    struct cmsghdr *c=CMSG_FIRSTHDR(&msg);
    ASSERT(c && c->cmsg_level==SOL_SOCKET && c->cmsg_type==SCM_RIGHTS &&
           c->cmsg_len==CMSG_LEN(sizeof(fd)) && !CMSG_NXTHDR(&msg,c));
    memcpy(&fd,CMSG_DATA(c),sizeof(fd));
    endpoint(fd);
    int flags=fcntl(fd,F_GETFL);
    ASSERT(flags>=0 && fcntl(fd,F_SETFL,flags|O_NONBLOCK)==0);
    return number(env,fd);
#endif
}
#endif
#if ROLE == 12004
// Match the analyzer's success exit mechanism, with a distinct failure code.
// Normal Node teardown requires system calls forbidden by its locked filter.
static val reject(val env,val info) {
    (void)env;
    (void)info;
    _exit(78);
}
#endif
val napi_register_module_v1(val env,val exports) {
    val fn;
    ASSERT(napi_create_function(env,"verify",6,verify,NULL,&fn)==0);
    ASSERT(napi_set_named_property(env,exports,"verify",fn)==0);
#if ROLE == 12001 || ROLE == 12003
    ASSERT(napi_create_function(env,"transfer",8,transfer,NULL,&fn)==0);
    ASSERT(napi_set_named_property(env,exports,"transfer",fn)==0);
#elif ROLE == 12004
    ASSERT(napi_create_function(env,"reject",6,reject,NULL,&fn)==0);
    ASSERT(napi_set_named_property(env,exports,"reject",fn)==0);
#endif
    return exports;
}
