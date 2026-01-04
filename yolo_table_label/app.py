from flask import Flask, request, Response, render_template, send_from_directory, make_response, send_file, jsonify
#import cv2
import os
import argparse
import glob
import sys
import logging
import shutil

logging.basicConfig(level=logging.DEBUG)

parser = argparse.ArgumentParser()
parser.add_argument("path", help="Path to the image directory (can contain subdirectories)")
parser.add_argument("target", help="Path to the directory where the files and labels should be saved to")
parser.add_argument("classlist", help="Path to a text file containing the label names after another in new lines")
parser.add_argument("-d", "--debug", action="store_true", help="Launch in debug mode")

args = parser.parse_args()

if not os.path.exists(args.path):
    exit(f"The given path '{args.path}' does not exist")

if not os.path.isfile(args.classlist):
    exit(f"The given file '{args.classlist}' does not exist")


all_images = [] # [[source file, has been analysed], ...]

def file_to_target_names(file):

    file_individual = file.replace(args.path, "")
    if file_individual.startswith("/"):
        file_individual = file_individual[1:]

    splits = file_individual.split(".")
    rump = os.path.join(args.target, "-".join(".".join(splits[:-1]).split("/")))
    #0print(rump)
    return rump + "." + splits[-1], rump + ".txt"

for file_ending in [".png", ".jpg"]:
    files = glob.glob(os.path.join(args.path, "**/*" + file_ending), recursive=True)

    exist = []
    for file in files:
        _, label_file = file_to_target_names(file)
        state = "open"
        if os.path.isfile(file[:-4] + "-rough.txt"):
            state = "rough"
        if os.path.isfile(label_file):
            state = "exists"

        exist.append(state)

    all_images += [[image, state] for image, state in zip(files, exist)]


image_index = 0

print("All images:", len(all_images))

# sort all images: order can be important logically/ergonomically
all_images = sorted(all_images, key=lambda x: x[0])

# load classlist
classlist = [x.strip() for x in open(args.classlist, "r").readlines()]

app = Flask(__name__)#, upload_folder=args.path)

@app.route("/")
def index():
    # call with image id directly
    return render_template("index.html", images_state=all_images, classes=classlist, folder=args.path)

@app.route("/load_image")
def load_image():
    global image_index
    #print("Requesting file", all_images[image_index][0], flush=True)
    return send_file(all_images[image_index][0], mimetype="image/png")

@app.route("/update_image", methods=["POST"])
def update_image():
    global image_index
    if request.method == "POST":
        res = request.json
        if "image" in res.keys():
            try:
                image_index = [x[0] for x in all_images].index(res["image"])
            except:
                print(res["image"], [x[0] for x in all_images])
                return "Image has not been found during load", 404

    return jsonify({"image": res["image"]})

@app.route("/commit_labels", methods=["POST"])
def commit_labels():
    global image_index
    res = request.json

    #print(res)
    image_path, label_path = file_to_target_names(all_images[image_index][0])
    with open(label_path, "w") as file:
        for label in res:
            # transfrom from (left, top, width, height) to (class, x_center, y_center, width, height)
            width = float(label["width"])
            height = float(label["height"])
            x_center = float(label["left"]) + width/2
            y_center = float(label["top"]) + height/2

            class_encoded = classlist.index(label["class"])
            
            line = [str(x) for x in [class_encoded, x_center, y_center, width, height]]
            file.write(" ".join(line) + "\n")

    # move the image to the target and rename
    shutil.copy(all_images[image_index][0], image_path)
    
    return str(len(res))

@app.route("/load_labels")
def load_labels():
    """Load the labels into the (top, left, height, width) json used by the frontend. Returns a non empty json response if the label file exists and has entries. 
    """
    _, label_path = file_to_target_names(all_images[image_index][0])
    #print(label_path)
    rough_label_path = all_images[image_index][0][:-4] + "-rough.txt"

    if not (os.path.exists(label_path) or os.path.exists(rough_label_path)):
        return jsonify({"message": "File does not exist", "state": 404}), 404

    if not os.path.exists(label_path):
        label_path = rough_label_path

    data = []
    with open(label_path, "r") as file:
        raw_data = file.readlines()
        for line in raw_data:
            if line.strip() == "":
                continue
            # the format is (class, x_center, y_center, width, height)
            line = line.split(" ")
            #print(line)
            width = float(line[3])
            height = float(line[4])
            top = float(line[2]) - height/2
            left = float(line[1]) - width/2

            # decode class index to name
            className = classlist[int(line[0])]
            data.append({"class": className, "top": top, "width": width, "left": left, "height": height})



    return jsonify(data)
            
def main():
    app.run(debug=args.debug)

if __name__=="__main__":
    #print(file_to_target_names(""))
    main()