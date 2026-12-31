// One synthetic, payload-free control in an explicitly armed window.
// A tuple is only a candidate. The controller must establish socket ownership
// independently before it can accept either of these packet counts.
#include <sys/stat.h>

enum { MG_CLIENT=19473, MG_SERVER=18447 };
struct split {
    unsigned armed,closed,gateway,management,syn,reply,client_fin,server_fin;
};

static int management_frame(struct split *m,unsigned src,unsigned dst,
                            unsigned flags,unsigned bytes) {
    int out=src==MG_CLIENT && dst==MG_SERVER;
    if(!out && !(src==MG_SERVER && dst==MG_CLIENT)) return 0;
    CHECK(m->armed && !m->closed && !bytes && ++m->management<=32,"management-window");
    if(m->management==1) {
        CHECK(out && flags==SYN,"management-open");
        m->syn=1;
    } else if(m->management==2) {
        CHECK(!out && flags==(SYN|ACK) && m->syn,"management-reply");
        m->reply=1;
    } else {
        CHECK(m->reply && (flags==ACK || flags==(ACK|1)),"management-flags");
        if(flags&1) {
            if(out) CHECK(++m->client_fin==1,"management-client");
            else CHECK(m->client_fin && ++m->server_fin==1,"management-server");
        }
    }
    return 1;
}

static void split_check(const struct split *m,unsigned total) {
    CHECK(m->armed && m->gateway>3 && m->management>=5 &&
          m->syn==1 && m->reply==1 && m->client_fin==1 && m->server_fin==1 &&
          m->management+m->gateway==total,"management-accounting");
}

static void split_receipt(const struct split *m,unsigned seq,unsigned total,
                          unsigned client,int index) {
    struct stat ns;
    CHECK(m->closed && stat("/proc/self/ns/net",&ns)==0 && ns.st_ino,"management-reference");
    split_check(m,total);
    printf("SPLIT %u %llu %d %u %d %d %d %u %u %u\n",seq,
           (unsigned long long)ns.st_ino,index,client,ORIGIN,MG_CLIENT,MG_SERVER,
           m->gateway,m->management,total);
}
