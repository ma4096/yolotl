"""Based on a given YOLO model, infer on all images in a folder and save label suggestions in the YOLO format.
"""

import argparse
from ultralytics import YOLO
#import shutil
#import datetime
import os
import glob

parser = argparse.ArgumentParser()
parser.add_argument("model", help="Path to the model file")
parser.add_argument("path", help="Path to the image directory (can contain subdirectories)")
#parser.add_argument("classlist", help="Path to a text file containing the label names after another in new lines")

args = parser.parse_args()

if not os.path.isfile(args.model):
    exit(f"The given file '{args.model}' does not exist")

if not os.path.exists(args.path):
    exit(f"The given path '{args.path}' does not exist")

all_images = [] # [[source file, has been analysed], ...]

def file_to_target_names(file):

    file_individual = file.replace(args.path, "")
    if file_individual.startswith("/"):
        file_individual = file_individual[1:]

    splits = file_individual.split(".")
    rump = os.path.join(args.target, "-".join(".".join(splits[:-1]).split("/")))
    #print(rump)
    return rump + "." + splits[-1], rump + ".txt"

for file_ending in [".png", ".jpg"]:
    files = glob.glob(os.path.join(args.path, "**/*" + file_ending), recursive=True)
    all_images += files

print(f"Now infering on {len(all_images)} images...")
model = YOLO(args.model)

results = []
step_size = 50
last_i = 0
for i in range(step_size, len(all_images), step_size):
    results += model.predict(all_images)
    last_i = i
    print(i)
results += model.predict(all_images)
#for image in all_images:
    #result = model.predict(image)
    #results.append(result)

print(f"Now post processing the results...")
for path, result in zip(all_images, results):
    # for every result, get the relative coordinates and class of the boxes and save to label 
    rows = []

    for box in result.boxes:
        coords = box.xywhn.tolist()[0]
        #center_x, center_y, width, height = coords[0], coords[1]
        clas = box.cls

        rows.append(" ".join([str(x) for x in ([int(clas[0])] + coords)]) + "\n")

    new_label_file = ".".join(path.split(".")[:-1]) + "-rough.txt"

    with open(new_label_file, "w") as file:
        file.writelines(rows)

print("Finished")