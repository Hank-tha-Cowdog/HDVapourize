
import tkinter as tk
from tkinter import ttk, messagebox
from components.file_selector import FileSelector
from components.parameter_panel import ParameterPanel
from tkinter import font
import sv_ttk
from components.progress_view import ProgressView
from components.log_viewer import LogViewer
from components.settings_window import SettingsWindow
import sys
import os
import subprocess
import threading
import queue
import re
import time
import psutil

class ProcessManager:
    """Manages the backend pipeline process."""
    def __init__(self, app):
        self.app = app
        self.process = None
        self.log_queue = queue.Queue()
        self.monitoring_thread = None

    def start(self, command):
        if self.process and self.process.poll() is None:
            messagebox.showwarning("Processing Active", "A processing task is already running.")
            return

        try:
            env = os.environ.copy()
            env["PYTHONIOENCODING"] = "utf-8"
            
            creation_flags = 0
            if sys.platform == "win32":
                creation_flags = subprocess.CREATE_NEW_PROCESS_GROUP

            self.process = subprocess.Popen(
                command,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                universal_newlines=True,
                encoding='utf-8',
                errors='replace',
                env=env,
                creationflags=creation_flags
            )

            self.monitoring_thread = threading.Thread(target=self._monitor_output, daemon=True)
            self.monitoring_thread.start()
            
            self.app.log_viewer.add_log("INFO: Backend process started.")
            self.app.update_ui_state(processing=True)

        except FileNotFoundError:
            messagebox.showerror("Error", f"Python executable not found at: {command[0]}")
            self.app.update_ui_state(processing=False)
        except Exception as e:
            messagebox.showerror("Error", f"Failed to start process: {e}")
            self.app.update_ui_state(processing=False)

    def _monitor_output(self):
        for line in iter(self.process.stdout.readline, ''):
            if line:
                self.log_queue.put(line)
        self.process.stdout.close()
        self.log_queue.put(None)

    def stop(self):
        if self.process and self.process.poll() is None:
            try:
                parent = psutil.Process(self.process.pid)
                children = parent.children(recursive=True)
                children.append(parent)
                for child in children:
                    child.terminate()
                gone, still_alive = psutil.wait_procs(children, timeout=5)
                for p in still_alive:
                    p.kill()
                self.app.log_viewer.add_log("INFO: Process terminated by user.")
            except psutil.NoSuchProcess:
                self.app.log_viewer.add_log("INFO: Process already terminated.")
            
            self.app.update_ui_state(processing=False)
        self.process = None


class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("HDVapourize")
        self.geometry("800x800")

        # App-wide configuration
        self.python_executable_path = tk.StringVar(value=r"C:\DEVELOPMENT_PROJECTS\vapoursynth_r70_20250312_1724\venv\Scripts\python.exe")
        self.process_manager = ProcessManager(self)

        # Set application icon
        try:
            if sys.platform == "darwin":
                icon_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "icons", "32x32.png"))
                self.icon = tk.PhotoImage(file=icon_path)
                self.iconphoto(True, self.icon)
            else:
                icon_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "icons", "icon.ico"))
                self.iconbitmap(icon_path)
        except tk.TclError as e:
            print(f"Icon not found, skipping icon setting: {e}")

        self.create_widgets()
        self.check_log_queue()
        
        # Set the theme
        sv_ttk.set_theme("dark")
        
        # Configure custom colors for the theme
        self.style = ttk.Style()
        self.style.configure("TProgressbar", thickness=10)
        
        # Update log viewer colors
        self.log_viewer.log_text.config(
            background="#2b2b2b", 
            foreground="#dcdcdc", 
            insertbackground="#dcdcdc"
        )
        
        # Update canvas color
        self.param_canvas.config(bg="#2b2b2b")
        

    def open_settings(self):
        SettingsWindow(self)

    def get_pipeline_parameters(self):
        params = self.param_frame
        args = []

        # Performance
        args.extend(['--thread_count', str(params.thread_count.get())])

        # Source Loading
        args.extend(['--source_filter', params.source_filter.get()])

        # QTGMC
        args.extend(['--qtgmc_preset', params.qtgmc_preset.get()])
        args.extend(['--field_order', params.field_order.get()])
        args.extend(['--source_matching', str(params.source_matching.get())])
        args.extend(['--lossless_mode', str(params.lossless_mode.get())])
        args.extend(['--sharpening', str(params.sharpening_control.get())])
        args.extend(['--match_enhancement', str(params.match_enhancement.get())])
        args.extend(['--tr0', str(params.tr0.get())])
        args.extend(['--tr1', str(params.tr1.get())])
        args.extend(['--tr2', str(params.tr2.get())])
        if params.enable_noise_processing.get():
            args.append('--enable_noise_processing')
        args.extend(['--noise_restoration', str(params.noise_restoration.get())])
        args.extend(['--ez_denoise', str(params.ez_denoise.get())])
        if params.chroma_motion.get():
            args.append('--chroma_motion')
        if params.chroma_noise.get():
            args.append('--chroma_noise')
        if params.precise_mode.get():
            args.append('--precise_mode')
        args.extend(['--rep0', str(params.rep0.get())])
        args.extend(['--rep2', str(params.rep2.get())])
        if params.border_handling.get():
            args.append('--border_handling')
        args.extend(['--frame_rate', params.frame_rate.get()])

        # Chroma Cleanup
        args.extend(['--prev_frame_weight', str(params.prev_frame_weight.get())])
        args.extend(['--two_frame_weight', str(params.two_frame_weight.get())])
        args.extend(['--vertical_strength', params.vertical_strength.get()])
        args.extend(['--aggressive_mode_thresh', str(params.aggressive_mode_thresh.get())])
        if params.horizontal_smoothing.get():
            args.append('--horizontal_smoothing')
        args.extend(['--horizontal_blend', str(params.horizontal_blend.get())])

        # Upscaling
        args.extend(['--nn_size', params.nn_size.get()])
        args.extend(['--neuron_count', params.neuron_count.get()])
        args.extend(['--quality_level', str(params.quality_level.get())])
        args.extend(['--edge_type', params.edge_type.get()])
        args.extend(['--field_processing', params.field_processing.get()])

        # Format
        args.extend(['--output_format', params.output_format.get()])
        args.extend(['--dithering', params.dithering.get()])

        # Advanced
        if params.debug_output.get():
            args.append('--debug')
        if params.gpu_monitoring.get():
            args.append('--gpu_monitoring')
        if params.performance_profiling.get():
            args.append('--performance_profiling')
            
        return args

    def start_processing(self):
        python_path = self.python_executable_path.get()
        if not python_path or not os.path.exists(python_path):
            messagebox.showerror("Configuration Error", "Python executable path is not set or is invalid. Please set it in Settings.")
            return

        if os.path.isdir(python_path):
            messagebox.showerror("Configuration Error", "The configured Python path is a directory, not an executable file. Please select the python.exe file inside your VapourSynth environment's Scripts folder.")
            return

        input_path = self.io_panel.input_path.get()
        output_path = self.io_panel.output_path.get()

        if not input_path or not output_path:
            messagebox.showerror("Input Error", "Please specify both input and output paths.")
            return

        # Construct the command
        script_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "hdvapourize-python", "vs_pipeline.py"))
        command = [
            python_path,
            script_path,
            '--input', input_path,
            '--output', output_path,
        ]

        # Add optional arguments from the UI
        if self.io_panel.processing_mode.get() == "Batch Mode":
            command.append('--batch_mode')
            if self.io_panel.recursive.get():
                command.append('--recursive')
        
        if self.io_panel.test_mode.get():
            command.append('--test_mode')
            command.extend(['--test_frames', str(self.io_panel.test_frame_count.get())])
            
        # Add pipeline parameters
        command.extend(self.get_pipeline_parameters())

        # Clear the log viewer and reset progress bars before starting
        self.log_viewer.clear_log()
        self.progress_view.reset()
        self.process_manager.start(command)

    def stop_processing(self):
        self.process_manager.stop()

    def check_log_queue(self):
        """Periodically check the queue for new log messages."""
        try:
            while True:
                line = self.process_manager.log_queue.get_nowait()
                if line is None:  # End of process signal
                    self.update_ui_state(processing=False)
                    self.process_manager.process = None
                    break
                
                log_line = line.strip()
                self.log_viewer.add_log(log_line)
                self.update_progress(log_line)
                
                if "✅ PROCESSING_SUCCESS" in log_line:
                    self.progress_view.file_progress_bar['value'] = self.progress_view.file_progress_bar['maximum']
                    messagebox.showinfo("Processing Complete", "The video processing has completed successfully.")

        except queue.Empty:
            pass  # No new messages

        self.after(100, self.check_log_queue)

    def update_progress(self, log_line):
        """Update progress bars based on log output from vs_pipeline.py."""
        
        # --- Rewrap Progress ---
        rewrap_match = re.search(r'REWRAP_PROGRESS: frame=\s*(\d+)\s+fps=\s*([\d\.]+).*total_frames=(\d+)', log_line)
        if rewrap_match:
            current_frame = int(rewrap_match.group(1))
            fps = float(rewrap_match.group(2))
            total_frames = int(rewrap_match.group(3))

            if total_frames > 0:
                self.progress_view.rewrap_progress_bar['maximum'] = total_frames
                self.progress_view.rewrap_progress_bar['value'] = current_frame
                
                percentage = (current_frame / total_frames) * 100
                
                remaining_frames = total_frames - current_frame
                if fps > 0:
                    eta_seconds = remaining_frames / fps
                    eta_str = time.strftime('%H:%M:%S', time.gmtime(eta_seconds))
                else:
                    eta_str = "--:--:--"
                
                self.progress_view.rewrap_progress_label.config(
                    text=f"{current_frame}/{total_frames} frames ({percentage:.1f}%) | {fps:.1f} fps | ETA: {eta_str}"
                )
            return

        # --- FFmpeg Progress ---
        # Example: frame=  100 fps= 23.4 q=-1.0 size=   12345kB time=00:00:04.00 bitrate= 25282.8kbits/s speed=0.934x
        ff_match = re.search(r'frame=\s*(\d+)\s+fps=\s*([\d\.]+)', log_line)
        if ff_match:
            current_frame = int(ff_match.group(1))
            fps = float(ff_match.group(2))
            
            total_frames = self.progress_view.file_progress_bar['maximum']
            
            if total_frames > 0:
                self.progress_view.file_progress_bar['value'] = current_frame
                
                percentage = (current_frame / total_frames) * 100
                
                remaining_frames = total_frames - current_frame
                if fps > 0:
                    eta_seconds = remaining_frames / fps
                    eta_str = time.strftime('%H:%M:%S', time.gmtime(eta_seconds))
                else:
                    eta_str = "--:--:--"
                
                self.progress_view.file_progress_label.config(
                    text=f"{current_frame}/{total_frames} frames ({percentage:.1f}%) | {fps:.1f} fps | ETA: {eta_str}"
                )
            return

        # --- Batch Progress ---
        # Example: [INFO] Processing file 1/10: my_video.mov
        batch_match = re.search(r'Processing file (\d+)/(\d+)', log_line)
        if batch_match:
            current_file = int(batch_match.group(1))
            total_files = int(batch_match.group(2))
            self.progress_view.batch_progress_bar['maximum'] = total_files
            self.progress_view.batch_progress_bar['value'] = current_file
            self.progress_view.batch_progress_label.config(text=f"{current_file}/{total_files} files")
            
            # Reset file progress for the new file
            self.progress_view.file_progress_bar['value'] = 0
            self.progress_view.file_progress_label.config(text="Waiting for progress data...")
            return
            
        # --- Frame Count Detection ---
        # Example: [INFO] Frame count detected: 2500
        frame_count_match = re.search(r'Frame count detected via metadata: (\d+)', log_line)
        if frame_count_match:
            total_frames = int(frame_count_match.group(1))
            self.progress_view.file_progress_bar['maximum'] = total_frames
            self.progress_view.file_progress_label.config(text=f"0/{total_frames} frames | 0.0 fps | ETA: --:--:--")
            return


    def update_ui_state(self, processing):
        """Enable/disable UI elements based on processing state."""
        state = "disabled" if processing else "normal"
        self.start_button.config(state=state)
        self.settings_button.config(state=state)
        # Keep stop button active only during processing
        self.stop_button.config(state="normal" if processing else "disabled")

        # Disable input fields during processing
        for child in self.io_panel.winfo_children():
            if isinstance(child, (ttk.Entry, ttk.Button, ttk.Checkbutton, ttk.Radiobutton, ttk.Scale)):
                child.config(state=state)
        
        # It's complex to disable all widgets in the scrollable frame,
        # so we can just disable the frame itself.
        # This is a simpler approach.
        self.param_canvas.config(state=state)


    def create_widgets(self):
        # Header Region
        header_frame = ttk.Frame(self, padding="10")
        header_frame.pack(fill="x")
        header_frame.columnconfigure(0, weight=1)

        # Title and Icon (Row 0)
        title_container = ttk.Frame(header_frame)
        title_container.grid(row=0, column=0, pady=(0, 10))

        try:
            icon_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "icons", "128x128.png"))
            self.title_icon = tk.PhotoImage(file=icon_path)
            icon_label = ttk.Label(title_container, image=self.title_icon)
            icon_label.pack(side="left", padx=(0, 10))
        except tk.TclError:
            print("Title icon not found.")

        title_font_name = "Medodica"
        try:
            # To handle cases where the font might not be available
            title_font = font.Font(family=title_font_name, size=28, weight="bold")
        except tk.TclError:
            print(f"Font '{title_font_name}' not found, using fallback.")
            title_font = font.Font(family="Arial", size=24, weight="bold")

        title_label = ttk.Label(title_container, text="HDVapourize", font=title_font)
        title_label.pack(side="left")

        # Action Buttons (Row 1)
        button_container = ttk.Frame(header_frame)
        button_container.grid(row=1, column=0)

        self.settings_button = ttk.Button(button_container, text="Settings", command=self.open_settings)
        self.settings_button.pack(side="left", padx=5)

        self.stop_button = ttk.Button(button_container, text="Stop", command=self.stop_processing, state="disabled")
        self.stop_button.pack(side="left", padx=5)

        self.start_button = ttk.Button(button_container, text="Start Processing", command=self.start_processing)
        self.start_button.pack(side="left", padx=5)

        # Main content area
        main_frame = ttk.Frame(self, padding="10")
        main_frame.pack(fill="both", expand=True)
        main_frame.columnconfigure(0, weight=1)
        main_frame.rowconfigure(1, weight=1)

        # Input/Output Panel
        self.io_panel = FileSelector(main_frame)
        self.io_panel.grid(row=0, column=0, sticky="ew", padx=5, pady=5)

        # Parameter Control Panel
        self.param_canvas = tk.Canvas(main_frame)
        self.param_canvas.grid(row=1, column=0, sticky="nsew", padx=5, pady=5)

        param_scrollbar = ttk.Scrollbar(main_frame, orient="vertical", command=self.param_canvas.yview)
        param_scrollbar.grid(row=1, column=1, sticky="ns")

        self.param_canvas.configure(yscrollcommand=param_scrollbar.set)

        self.param_frame = ParameterPanel(self.param_canvas)
        self.param_window = self.param_canvas.create_window((0, 0), window=self.param_frame, anchor="nw")

        def on_canvas_configure(event):
            canvas_width = event.width
            self.param_canvas.itemconfig(self.param_window, width=canvas_width)

        self.param_canvas.bind("<Configure>", on_canvas_configure)
        self.param_frame.bind("<Configure>", lambda e: self.param_canvas.configure(scrollregion=self.param_canvas.bbox("all")))


        # Progress and Status Region
        status_frame = ttk.Frame(self, padding="10")
        status_frame.pack(fill="x", pady=5)

        self.progress_view = ProgressView(status_frame)
        self.progress_view.pack(fill="x", expand=True)

        self.log_viewer = LogViewer(status_frame)
        self.log_viewer.pack(fill="x", expand=True, pady=5)

    def on_closing(self):
        if self.process_manager.process and self.process_manager.process.poll() is None:
            if messagebox.askokcancel("Quit", "A process is still running. Do you want to quit and stop the process?"):
                self.process_manager.stop()
                self.destroy()
        else:
            self.destroy()

if __name__ == "__main__":
    app = App()
    app.protocol("WM_DELETE_WINDOW", app.on_closing)
    app.mainloop()
