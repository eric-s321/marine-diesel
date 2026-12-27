"""A local copy of the site to test against. It can send a film from the middle, as GitHub does, or refuse to (norange)."""
import http.server,os,re,sys,threading,functools
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.vtt':'text/vtt','.webp':'image/webp','.woff2':'font/woff2','.js':'text/javascript'}
    ranges=True;hits=[]
    protocol_version='HTTP/1.1'
    def log_message(s,*a):pass
    def do_POST(s):
        b=s.rfile.read(int(s.headers['Content-Length'])).decode();t=re.search(r'tag=([\w-]+)',s.path)[1];open(f'/tmp/report-{t}.txt','w').write(b);print(b,flush=True);s.send_response(204);s.send_header('Content-Length','0');s.end_headers()
    def do_GET(s):
        p=s.translate_path(s.path);r=s.headers.get('Range');type(s).hits.append((s.path,r))
        if os.path.isdir(p) and not s.path.split('?')[0].endswith('/'):return super().do_GET()
        if os.path.isdir(p):p=os.path.join(p,'index.html')
        if not os.path.isfile(p):s.send_error(404);return
        n=os.path.getsize(p);a,b=0,n-1;m=re.match(r'bytes=(\d+)-(\d*)',r or '')
        if m and s.ranges:a=int(m[1]);b=min(int(m[2]) if m[2] else n-1,n-1);s.send_response(206);s.send_header('Content-Range',f'bytes {a}-{b}/{n}')
        else:s.send_response(200)
        s.send_header('Content-Type',s.guess_type(p));s.send_header('Content-Length',str(b-a+1))
        if s.ranges:s.send_header('Accept-Ranges','bytes')
        s.end_headers()
        try:
            with open(p,'rb') as f:
                f.seek(a);left=b-a+1
                while left>0:
                    c=f.read(min(262144,left))
                    if not c:break
                    s.wfile.write(c);left-=len(c)
        except (BrokenPipeError,ConnectionResetError):s.close_connection=True
class S(http.server.ThreadingHTTPServer):
    daemon_threads=True
    def handle_error(s,*a):pass
def start(root,ranges=True):
    h=type('K',(H,),{'ranges':ranges,'hits':[]});v=S(('127.0.0.1',0),functools.partial(h,directory=root));threading.Thread(target=v.serve_forever,daemon=True).start();return v.server_port,h

if __name__=='__main__':
    v=S(('127.0.0.1',8123),functools.partial(type('K',(H,),{'ranges':True,'hits':[]}),directory='.'));v.serve_forever()
