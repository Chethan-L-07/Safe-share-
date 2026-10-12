import subprocess
import sys
import time
import os

def start_safeshare():
    print("=" * 60)
    print(" SAFESHARE: AI IMAGE PRIVACY & EXPOSURE MANAGEMENT SYSTEM")
    print("=" * 60)

    # 1. Start Backend Uvicorn Process
    backend_dir = os.path.join(os.path.dirname(__file__), "backend")
    frontend_dir = os.path.join(os.path.dirname(__file__), "frontend")

    print("[1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
        cwd=backend_dir
    )

    time.sleep(2)

    # 2. Start Frontend Vite Process
    print("[2/2] Starting Vite React Frontend on http://localhost:5173 ...")
    frontend_cmd = "npm.cmd" if os.name == "nt" else "npm"
    frontend_proc = subprocess.Popen(
        [frontend_cmd, "run", "dev"],
        cwd=frontend_dir
    )

    print("\nSafeShare is running live!")
    print(">> Frontend UI: http://localhost:5173")
    print(">> Backend API: http://127.0.0.1:8000/docs")
    print("\nPress Ctrl+C to terminate both servers.")

    try:
        backend_proc.wait()
        frontend_proc.wait()
    except KeyboardInterrupt:
        print("\nShutting down SafeShare...")
        backend_proc.terminate()
        frontend_proc.terminate()

if __name__ == "__main__":
    start_safeshare()
