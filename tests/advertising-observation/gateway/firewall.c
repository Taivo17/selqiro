// Local Linux fixture. Install after trusted startup, before requesting a
// grant. Only the broker (fd 3) can pass in an already connected endpoint.
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/seccomp.h>
#include <signal.h>
#include <stddef.h>
#include <stdint.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#if !defined(__linux__) || !defined(__x86_64__) || defined(__ILP32__)
#error The gateway test requires the Linux x86-64 ABI.
#endif

#define LOAD(field) BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, field))
#define EQ(n, yes, no) BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, n, yes, no)
#define DENY BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ERRNO | EPERM)
#define ALLOW BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ALLOW)
#define SIMPLE(call) EQ(SYS_##call, 0, 1), ALLOW
#define NO_EXEC LOAD(args[2]), BPF_JUMP(BPF_JMP | BPF_JSET | BPF_K, PROT_EXEC, 0, 1), DENY

#ifdef SELQIRO_SPLIT_BROKER
// A separate test artifact. The normal gateway never accepts extra fds.
static void restrict_calls(uint32_t analyzer, uint32_t worker, uint32_t opener) {
#else
static void restrict_calls(uint32_t analyzer) {
#endif
    // All argument comparisons are for int parameters, low word first.
    // Unknown calls, including x32 variants, are denied. In particular there
    // is no socket, connect, bind, listen, accept, io_uring, pidfd,
    // open, executable mapping, clone or exec permission.
    struct sock_filter rules[] = {
        LOAD(arch), EQ(AUDIT_ARCH_X86_64, 1, 0),
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_KILL_PROCESS),
        LOAD(nr),
#ifdef SELQIRO_SPLIT_BROKER
        // Node uses recvmsg even for ordinary IPC without a handle.
        EQ(SYS_recvmsg, 0, 6), LOAD(args[0]), EQ(3, 2, 0),
        EQ(worker, 1, 0), EQ(opener, 0, 1), ALLOW, DENY,
        // Only the disposable gateway can receive the transferred socket.
        EQ(SYS_sendmsg, 0, 4), LOAD(args[0]), EQ(worker, 0, 1), ALLOW, DENY,
#else
        EQ(SYS_recvmsg, 0, 4), LOAD(args[0]), EQ(3, 0, 1), ALLOW, DENY,
#endif
        // Only termination of the already running inspector is allowed.
        EQ(SYS_kill, 0, 7), LOAD(args[0]), EQ(0, 4, 0), EQ(analyzer, 0, 3),
        LOAD(args[1]), EQ(SIGKILL, 0, 1), ALLOW, DENY,
        EQ(SYS_fcntl, 0, 7), LOAD(args[1]), EQ(F_GETFD, 3, 0), EQ(F_SETFD, 2, 0),
        EQ(F_GETFL, 1, 0), EQ(F_SETFL, 0, 1), ALLOW, DENY,
        EQ(SYS_mmap, 0, 7), NO_EXEC, LOAD(args[3]),
        BPF_JUMP(BPF_JMP | BPF_JSET | BPF_K, MAP_ANONYMOUS, 0, 1), ALLOW, DENY,
        EQ(SYS_mprotect, 0, 4), NO_EXEC, ALLOW,
        SIMPLE(munmap), SIMPLE(brk), SIMPLE(madvise),
        SIMPLE(futex), SIMPLE(clock_gettime), SIMPLE(sched_yield),
        SIMPLE(getpid), SIMPLE(gettid), SIMPLE(getrandom), SIMPLE(getrusage),
        SIMPLE(rt_sigprocmask), SIMPLE(rt_sigreturn), SIMPLE(rt_sigaction),
        SIMPLE(read), SIMPLE(recvfrom), SIMPLE(readv), SIMPLE(write), SIMPLE(writev), SIMPLE(close),
        SIMPLE(getpeername), SIMPLE(getsockname), SIMPLE(getsockopt), SIMPLE(shutdown),
        SIMPLE(epoll_ctl), SIMPLE(epoll_wait), SIMPLE(epoll_pwait), SIMPLE(epoll_pwait2),
        // ResetStdio checks already open standard handles during Node exit.
        SIMPLE(fstat),
        EQ(SYS_newfstatat, 0, 6), LOAD(args[0]),
        BPF_JUMP(BPF_JMP | BPF_JGT | BPF_K, 2, 3, 0),
        LOAD(args[3]), EQ(AT_EMPTY_PATH, 0, 1), ALLOW, DENY,
        SIMPLE(wait4), SIMPLE(exit), SIMPLE(exit_group),
        DENY,
    };
    struct sock_fprog filter = {
        .len = (unsigned short)(sizeof(rules) / sizeof(rules[0])), .filter = rules,
    };
    // A positive TSYNC return means that a thread could not synchronize.
    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0 ||
        prctl(PR_SET_DUMPABLE, 0, 0, 0, 0) != 0 ||
        syscall(SYS_seccomp, SECCOMP_SET_MODE_FILTER, SECCOMP_FILTER_FLAG_TSYNC, &filter) != 0)
        _exit(70);
}

#define REQUIRE_DENIED(action) do { errno = 0; if ((action) != -1 || errno != EPERM) _exit(71); } while (0)
static void verify_denials(void) {
    REQUIRE_DENIED(socket(AF_INET, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_INET6, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_UNIX, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_INET, SOCK_DGRAM, 0));
    // Invalid descriptors exercise the syscall gates without any real target.
    REQUIRE_DENIED(connect(-1, NULL, 0));
    REQUIRE_DENIED(bind(-1, NULL, 0));
    REQUIRE_DENIED(listen(-1, 0));
    REQUIRE_DENIED(sendmsg(-1, NULL, 0));
    REQUIRE_DENIED(recvmsg(-1, NULL, 0));
    REQUIRE_DENIED(open(".", O_RDONLY));
    REQUIRE_DENIED(kill(getpid(), 0));
}

// Minimal stable Node-API declarations for the headerless Node test runtime.
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef napi_value (*napi_callback)(napi_env, napi_callback_info);
extern int napi_create_function(napi_env, const char *, size_t, napi_callback, void *, napi_value *);
extern int napi_get_cb_info(napi_env, napi_callback_info, size_t *, napi_value *, napi_value *, void **);
extern int napi_get_value_uint32(napi_env, napi_value, uint32_t *);
extern int napi_get_boolean(napi_env, _Bool, napi_value *);

static napi_value install(napi_env env, napi_callback_info info) {
#ifdef SELQIRO_SPLIT_BROKER
    size_t count = 3;
    napi_value args[3], result;
    uint32_t child, worker, opener;
    if (napi_get_cb_info(env, info, &count, args, NULL, NULL) != 0 || count != 3 ||
        napi_get_value_uint32(env, args[0], &child) != 0 || child < 2 || child > INT32_MAX ||
        napi_get_value_uint32(env, args[1], &worker) != 0 || worker < 4 || worker > INT32_MAX ||
        napi_get_value_uint32(env, args[2], &opener) != 0 || opener < 4 || opener > INT32_MAX ||
        worker == opener || napi_get_boolean(env, 1, &result) != 0) _exit(70);
    restrict_calls(child, worker, opener);
#else
    size_t count = 1;
    napi_value pid, result;
    uint32_t analyzer;
    if (napi_get_cb_info(env, info, &count, &pid, NULL, NULL) != 0 || count != 1 ||
        napi_get_value_uint32(env, pid, &analyzer) != 0 || analyzer == 1 || analyzer > INT32_MAX ||
        napi_get_boolean(env, 1, &result) != 0) _exit(70);
    restrict_calls(analyzer);
#endif
    verify_denials();
    return result;
}

napi_value napi_register_module_v1(napi_env env, napi_value exports) {
    (void)exports;
    napi_value lock;
    if (napi_create_function(env, "install", 7, install, NULL, &lock) != 0) _exit(70);
    return lock;
}
