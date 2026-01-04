# YoloTL
yolo table label

A small utility to collect and label images for training yolo models, running as a local flask server with a web interface.

Most importantly, the drawing of bounding boxes and assignment of classes is separated. This was useful for a project (see [here](https://github.com/ISEM-TUHH/billard-camera-module)) working with a lot of similar labels.

## Installation
1. Clone this repo
2. Go to the main directory of the repo (with `pyproject.toml` in it)
3. `pip install -e .`
    - If you also use anaconda, follow up with `conda develop .`
    - Depends on `flask`    
    - Optionally also install `ultralytics` if you want to use `rough_infer.py` (see below)

## Usage
- Run `yolotl [input dir] [output dir] [classname list file]` (see `yolotl -h` for help).
- Open `127.0.0.1:5000` in your webbrowser.

## Interface
![Example of the interface of YoloTL](https://github.com/ma4096/yolotl/blob/main/docs/example.png?raw=true)

The list on the right shows all images (nested) in the input directory, sorted alphabetically. Colors indicate the progress of each image: <span style="color:#f66151">unlabeled</span>, <span style="color:orange">rough labeled</span> and <span style="color:greenyellow">fully labeled</span>.

The current image is displayed in native resolution on the right with bounding boxes ("extractors") as green boxes. Click and drag on the image to create these boxes, drag boxes to move them. 
Use `x` to create a default box (set the size in `%` in the options on the left) at your current mouse positions.

In the table at the bottom your extractors are displayed with the image cropped to the bounding box. Click on the cell corresponding to the class of the bounding box.

Finally, save the labels by clicking on `Commit labels` below the image selection. Unless there is an error, you can proceed to the next image.

## Rough labeling
The script `rough_infer.py` uses a given YOLO model to generate suggestions for labels for the images given in the directory provided. They get saved in the same place as the images ending on `-rough.txt` instaed of, e.g., `.jpg`. This can speed things up :)