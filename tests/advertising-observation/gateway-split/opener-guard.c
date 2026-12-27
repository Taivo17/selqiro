// Launch only the synthetic one-shot opener. Install rules while single-threaded.
// The container independently supplies the loopback-only network namespace.
#define _GNU_SOURCE
#include <errno.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/landlock.h>
#include <linux/seccomp.h>
#include <netinet/in.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#if !defined(__linux__) || !defined(__x86_64__) || defined(__ILP32__)
#error Linux x86-64 required
#endif

static void restrict_port(unsigned port) {
    long abi = syscall(SYS_landlock_create_ruleset, NULL, 0, LANDLOCK_CREATE_RULESET_VERSION);
    if (abi < 4) _exit(81);
    const struct landlock_ruleset_attr rules = {
        .handled_access_net = LANDLOCK_ACCESS_NET_CONNECT_TCP | LANDLOCK_ACCESS_NET_BIND_TCP
    };
    const struct landlock_net_port_attr only = {
        .allowed_access = LANDLOCK_ACCESS_NET_CONNECT_TCP, .port = port
    };
    // Only the two ABI v4 fields. No unhandled fallback on older kernels.
    const size_t size = offsetof(struct landlock_ruleset_attr, handled_access_net) + sizeof(uint64_t);
    int fd = syscall(SYS_landlock_create_ruleset, &rules, size, 0);
    if (fd < 0 || syscall(SYS_landlock_add_rule, fd, LANDLOCK_RULE_NET_PORT, &only, 0) != 0 ||
        syscall(SYS_landlock_restrict_self, fd, 0) != 0 || close(fd) != 0) _exit(82);
}

#define LOAD(f) BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, f))
#define EQ(n, yes, no) BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, n, yes, no)
#define DENY BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ERRNO | EPERM)
#define ALLOW BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ALLOW)
#define FORBID(name) EQ(SYS_##name, 0, 1), DENY

static void restrict_sockets(void) {
    // Additional network-only filter, not a replacement for the worker filters.
    // The inherited IPC socket is already open. Never create a new Unix socket.
    struct sock_filter rules[] = {
        LOAD(arch), EQ(AUDIT_ARCH_X86_64, 1, 0),
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_KILL_PROCESS),
        LOAD(nr), BPF_JUMP(BPF_JMP | BPF_JGE | BPF_K, 0x40000000, 0, 1), DENY,
        FORBID(io_uring_setup), FORBID(io_uring_enter), FORBID(io_uring_register),
        FORBID(socketpair), FORBID(bind), FORBID(listen), FORBID(accept), FORBID(accept4),
        FORBID(setns), FORBID(unshare), FORBID(pidfd_getfd), FORBID(ptrace),
        EQ(SYS_socket, 1, 0), ALLOW,
        LOAD(args[0]), EQ(AF_INET, 1, 0), DENY,
        LOAD(args[1]), BPF_STMT(BPF_ALU | BPF_AND | BPF_K, ~(unsigned)(SOCK_CLOEXEC | SOCK_NONBLOCK)),
        EQ(SOCK_STREAM, 1, 0), DENY,
        LOAD(args[2]), EQ(0, 1, 0), EQ(IPPROTO_TCP, 0, 1), ALLOW, DENY
    };
    struct sock_fprog filter = {.len = sizeof(rules) / sizeof(*rules), .filter = rules};
    if (syscall(SYS_seccomp, SECCOMP_SET_MODE_FILTER, 0, &filter) != 0) _exit(83);
    if (socket(AF_INET6, SOCK_STREAM, 0) != -1 || errno != EPERM ||
        socket(AF_UNIX, SOCK_STREAM, 0) != -1 || errno != EPERM ||
        socket(AF_INET, SOCK_DGRAM, 0) != -1 || errno != EPERM) _exit(84);
}

int main(int argc, char **argv) {
    // fork(execPath) supplies the fixed Node options, script and selected port.
    if (argc != 6 || strcmp(argv[1], "--permission") ||
        strncmp(argv[2], "--allow-fs-read=", 16) || strncmp(argv[3], "--allow-fs-read=", 16) ||
        strcmp(argv[4], OPENER_FILE)) return 80;
    const char *number = argv[5];
    if (!number[0] || strlen(number) > 5 || strspn(number, "0123456789") != strlen(number)) return 80;
    unsigned long port = strtoul(number, NULL, 10);
    if (port < 1024 || port > 65535 || port == 5432 || port == 6543) return 80;
    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0) return 80;
    restrict_port((unsigned)port);
    restrict_sockets();
    argv[0] = NODE_BINARY;
    execv(NODE_BINARY, argv);
    return 85;
}
