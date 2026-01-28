# HDVapourize UI

This document provides instructions for running and configuring the HDVapourize user interface.

## Overview

The HDVapourize UI is a graphical frontend built with Python's Tkinter library. It is designed to provide a user-friendly way to control the `vs_pipeline.py` VapourSynth processing script.

## Prerequisites

1.  **Python 3:** The UI is written in Python 3.
2.  **Tkinter:** This is included by default with most Python 3 installations. If you are using a minimal Python installation on Windows, you may need to ensure the "tcl/tk and IDLE" option was selected during installation.
3.  **Cyberpunk Font (Optional):** For the intended visual style, you can download and install the "SAIBA-45" font. You can find it with a quick web search.

## Running the Application

To run the user interface, execute the following command from the project's root directory:

```bash
python3 hdvapourize-ui/main_window.py
```

## Backend Configuration for Windows

The UI is cross-platform, but it must be configured to communicate with your specific VapourSynth environment on your Windows machine.

**IMPORTANT:** The UI is not yet connected to the backend. Before this can be done, the application needs to know the full path to the Python executable located inside your VapourSynth virtual environment.

Based on the information you provided, this path would be:
`C:\DEVELOPMENT_PROJECTS\vapoursynth_r70_20250312_1724\venv\Scripts\python.exe`

When the backend integration is implemented, the UI will use this specific Python executable to run the `vs_pipeline.py` script, ensuring that all of your VapourSynth dependencies are found and used correctly. This will be a required setting in the application.