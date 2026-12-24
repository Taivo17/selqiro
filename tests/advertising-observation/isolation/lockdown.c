// Test-only Node-API initializer for the offline Linux worker. No jobs or
// network data may be read before this module has returned successfully.
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/seccomp.h>
#include <stddef.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#if !defined(__linux__) || !defined(__x86_64__) || defined(__ILP32__)
#error This offline test supports the Linux x86-64 ABI only.
#endif

#define LOAD(field) BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, field))
#define EQ(n, yes, no) BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, n, yes, no)
#define DENY BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ERRNO | EPERM)
#define ALLOW BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ALLOW)
#define SIMPLE(call) EQ(SYS_##call, 0, 1), ALLOW
#define ONLY_FD(call, fd) EQ(SYS_##call, 0, 4), LOAD(args[0]), EQ(fd, 0, 1), ALLOW, DENY
#define NO_EXEC LOAD(args[2]), BPF_JUMP(BPF_JMP | BPF_JSET | BPF_K, PROT_EXEC, 0, 1), DENY

static void restrict_calls(void) {
    // All argument checks here are for 32-bit int parameters on little-endian
    // x86-64. Exact syscall equality excludes x32 numbers. No fallback ABI.
    struct sock_filter rules[] = {
        LOAD(arch), EQ(AUDIT_ARCH_X86_64, 1, 0),
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_KILL_PROCESS),
        LOAD(nr),
        ONLY_FD(read, STDIN_FILENO),
        ONLY_FD(write, STDOUT_FILENO),
        EQ(SYS_mmap, 0, 7), NO_EXEC, LOAD(args[3]),
        BPF_JUMP(BPF_JMP | BPF_JSET | BPF_K, MAP_ANONYMOUS, 0, 1), ALLOW, DENY,
        EQ(SYS_mprotect, 0, 4), NO_EXEC, ALLOW,
        SIMPLE(munmap), SIMPLE(brk), SIMPLE(madvise),
        SIMPLE(futex), SIMPLE(clock_gettime), SIMPLE(sched_yield),
        SIMPLE(getpid), SIMPLE(gettid), SIMPLE(getrandom),
        SIMPLE(rt_sigprocmask), SIMPLE(rt_sigreturn),
        SIMPLE(exit), SIMPLE(exit_group),
        DENY,
    };
    struct sock_fprog filter = {
        .len = (unsigned short)(sizeof(rules) / sizeof(rules[0])), .filter = rules,
    };
    // A positive TSYNC return identifies an unsynchronized thread. Abort the
    // entire process on any failure, including a partial installation.
    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0 ||
        prctl(PR_SET_DUMPABLE, 0, 0, 0, 0) != 0 ||
        syscall(SYS_seccomp, SECCOMP_SET_MODE_FILTER, SECCOMP_FILTER_FLAG_TSYNC, &filter) != 0)
        _exit(70);
}

static void limit(int kind, rlim_t maximum) {
    struct rlimit value;
    if (getrlimit(kind, &value) != 0) _exit(70);
    if (value.rlim_cur > maximum) value.rlim_cur = maximum;
    value.rlim_max = value.rlim_cur;
    if (setrlimit(kind, &value) != 0) _exit(70);
}

// No connect or send is attempted, even if a probe unexpectedly succeeds.
// The file is the staged test script, never a real credential or system file.
#define REQUIRE_DENIED(action) do { errno = 0; if ((action) != -1 || errno != EPERM) _exit(71); } while (0)
static void verify_denials(void) {
    REQUIRE_DENIED(socket(AF_INET, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_INET6, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_UNIX, SOCK_STREAM, 0));
    REQUIRE_DENIED(socket(AF_INET, SOCK_DGRAM, 0));
    REQUIRE_DENIED(open("worker.cjs", O_RDONLY));
    REQUIRE_DENIED(open("worker.cjs", O_WRONLY));
    REQUIRE_DENIED(dup(STDIN_FILENO));
    REQUIRE_DENIED(read(STDOUT_FILENO, NULL, 0));
    REQUIRE_DENIED(write(STDIN_FILENO, NULL, 0));
    REQUIRE_DENIED(write(STDERR_FILENO, NULL, 0));
    REQUIRE_DENIED(syscall(SYS_getppid));
}

// Only the stable Node-API v1 initialization ABI is needed. The test
// runtime can be a standalone Node binary without development headers.
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef napi_value (*napi_callback)(napi_env, napi_callback_info);
extern int napi_create_function(napi_env, const char *, size_t, napi_callback, void *, napi_value *);

// A process given only read(0) and write(1) cannot tear down the libuv
// event loop normally. Exit as one unit after synchronous output. The
// supervisor still rejects empty, partial or malformed output on exit 0.
static napi_value finish(napi_env env, napi_callback_info args) {
    (void)env;
    (void)args;
    _exit(0);
}

napi_value napi_register_module_v1(napi_env env, napi_value exports) {
    (void)exports;
    napi_value stop;
    if (napi_create_function(env, "finish", 6, finish, NULL, &stop) != 0) _exit(70);
    limit(RLIMIT_CORE, 0);
    limit(RLIMIT_FSIZE, 0);
    limit(RLIMIT_CPU, 5);
    limit(RLIMIT_AS, 1536UL * 1024 * 1024);
    restrict_calls();
    verify_denials();
    return stop;
}
