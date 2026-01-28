
import tkinter as tk
from tkinter import ttk

class LogViewer(ttk.LabelFrame):
    def __init__(self, parent, text="Log Viewer", **kwargs):
        super().__init__(parent, text=text, **kwargs)
        self.create_widgets()

    def create_widgets(self):
        self.log_text = tk.Text(self, height=10, wrap="word", state="disabled")
        self.log_text.pack(fill="both", expand=True, padx=5, pady=5)

        scrollbar = ttk.Scrollbar(self, command=self.log_text.yview)
        scrollbar.pack(side="right", fill="y")
        self.log_text.config(yscrollcommand=scrollbar.set)

        self.add_log("INFO: Application started.")
        self.add_log("INFO: Ready to process files.")

    def add_log(self, message):
        """Adds a new message to the log viewer."""
        self.log_text.config(state="normal")
        self.log_text.insert("end", message + "\n")
        self.log_text.see("end")  # Scroll to the bottom
        self.log_text.config(state="disabled")

    def clear_log(self):
        """Clears all messages from the log viewer."""
        self.log_text.config(state="normal")
        self.log_text.delete("1.0", "end")
        self.log_text.config(state="disabled")

if __name__ == '__main__':
    root = tk.Tk()
    root.title("Log Viewer Test")
    log_viewer = LogViewer(root)
    log_viewer.pack(fill="both", expand=True, padx=10, pady=10)

    def add_test_message():
        import datetime
        now = datetime.datetime.now().strftime("%H:%M:%S")
        log_viewer.add_log(f"[{now}] This is a test message.")

    test_button = ttk.Button(root, text="Add Test Log", command=add_test_message)
    test_button.pack(pady=5)
    
    clear_button = ttk.Button(root, text="Clear Log", command=log_viewer.clear_log)
    clear_button.pack(pady=5)

    root.mainloop()
