"""
Silent HTTP server launcher for the Drag Racing game.
Run with: pythonw run.py
No console window will appear.
"""
import http.server
import os
import socket
import subprocess
import sys
import webbrowser

PORT = 8000
FALLBACK_PORTS = [8001, 8002, 8003, 8080, 8081]

def find_available_port(start_port):
    """Find an available port starting from start_port."""
    for port in [start_port] + FALLBACK_PORTS:
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(('localhost', port))
                return port
        except OSError:
            continue
    # If all predefined ports are taken, try random
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(('localhost', 0))
        return s.getsockname()[1]

def main():
    # Change to the script's directory
    os.chdir(os.path.dirname(os.path.abspath(__file__)))

    # Find available port
    port = find_available_port(PORT)

    # Create handler
    handler = http.server.SimpleHTTPRequestHandler

    # Start server
    with http.server.HTTPServer(('localhost', port), handler) as httpd:
        # Open browser after a short delay to let the server start
        def open_browser():
            import time
            time.sleep(0.5)
            url = f'http://localhost:{port}'
            webbrowser.open(url)

        import threading
        browser_thread = threading.Thread(target=open_browser, daemon=True)
        browser_thread.start()

        # Serve forever (until the process is killed)
        httpd.serve_forever()

if __name__ == '__main__':
    main()
