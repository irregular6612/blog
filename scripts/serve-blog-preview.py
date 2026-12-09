"""Serve a Quartz preview under /blog on the loopback interface."""

from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class BlogPreviewHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not urlsplit(self.path).path.startswith("/blog/"):
            self.send_error(404)
            return
        super().do_GET()

    def translate_path(self, path):
        url_path = urlsplit(path).path.removeprefix("/blog")
        filename = Path(super().translate_path(url_path))
        html = filename.with_suffix(filename.suffix + ".html")
        empty_route = not filename.exists() or (
            filename.is_dir() and not (filename / "index.html").is_file()
        )
        if empty_route and html.is_file() and not url_path.endswith("/"):
            return str(html)
        return str(filename)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--port", type=int, default=8075)
    args = parser.parse_args()
    handler = partial(BlogPreviewHandler, directory=args.output.resolve(strict=True))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"http://localhost:{args.port}/blog/", flush=True)
        server.serve_forever()
