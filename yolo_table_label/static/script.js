function reload_image() {
    new_src = "/load_image?" + new Date().getTime();
    document.querySelector(".main-image").src = new_src;
    document.querySelector(".mini-image").src = new_src;
}
document.querySelector(".main-image").addEventListener("load", (e) => {
    load_labels();

    try {
        document.querySelector(".selected-image").classList.remove("selected-image");
    } catch (error) {
        //console.log(error)
    }
    document.getElementById(image_path).classList.add("selected-image");
})

// click on a name in the table to load it.
function select_image(path) {
    console.log(path)
    image_path = path;
    fetch("/update_image",{
		method: "POST",
		headers: {
			"Accept": "content/plain",
			"Content-Type": "application/json"
		},
		body: JSON.stringify({"image": path})
    })
        .then((res) => res.json())
        .then((res) => {
            reload_image();

            //load_labels(); // now handled with an event listener for right timing
        })
    }

function get_cropped_image(top_local, size) {
    var canvas = document.createElement("canvas");
    canvas.classList.add(".cropped-image");
    const ctx = canvas.getContext("2d")
    const img = new Image();
    img.onload = function() {
        //console.log("top_local, size:", top_local, size);
        canvas.width = size[0];
        canvas.height = size[1];
        //ctx.drawImage(img, top_local[0] - window.scrollX, top_local[1] - window.scrollY, size[0], size[1], 0, 0, size[0], size[1]);
        ctx.drawImage(img, top_local[0], top_local[1], size[0], size[1], 0, 0, size[0], size[1]);
    }
    img.src = document.querySelector(".main-image").src; // will load from cache

    return canvas
}

function add_table_row(top_local, size) {
    // based on top_local [x, y] and size [width, height], crop the image and generate a new table
    classList = document.getElementById('classes').rows[0].cells;
    classes = classList.length - 3;
    var tr = document.createElement("tr");

    var td = document.createElement("td");
    td.classList.add("canvas-cell");
    // get the cropped image
    canvas = get_cropped_image(top_local, size);
    td.appendChild(canvas);

    tr.appendChild(td);
    for (var i = 0; i < classes; i++) {
        var td = document.createElement("td");
        td.classList.add("class-" + classList[i+2].innerText);
        td.classList.add("class")
        tr.appendChild(td);
    }
    var td = document.createElement("td");
    td.classList.add("delete-field");
    td.innerHTML = "x"
    tr.appendChild(td);

    tr.id = "entry-" + row_counter + "-row";
    row_counter++;

    document.getElementById("classes").querySelector("tbody").appendChild(tr)

    // add the rectangle data to the rows dom dataset
    set_entry_dataset(tr, { // ugly conversion, but too lazy to correct it beforehand :)
        "top": measurements[3], 
        "left": measurements[2],
        "width": measurements[0],
        "height": measurements[1]
    })

    // add all the event listeners for manipulating the table
    // 1. delete the row
    tr.querySelector(".delete-field").addEventListener("click", (e) => {
        e.target.parentElement.remove();
        document.getElementById(e.target.parentElement.id.replace("-row", "-rectangle")).remove();
    })
    // 2. set/change the class
    class_selection = tr.querySelectorAll(".class");
    class_selection.forEach((element) => {
        element.addEventListener("click", (e) => {
            cls = e.target.parentElement.querySelectorAll(".class");

            cls.forEach((ele2) => {
                ele2.classList.remove("selected-class");
            })
            e.target.classList.add("selected-class");
            
            set_entry_dataset(tr, {"class": e.target.classList[0].replace("class-", "")});
        })
    })

    // TODO: manipulate the rectangle

}

function set_entry_dataset(row, json) {
    Object.keys(json).forEach((key) => {
        row.dataset[key] = json[key];
    })
}
function get_entry_dataset(row) {
    //console.log("Dataset of row:", row.dataset, row)
    return JSON.parse(JSON.stringify(row.dataset));
}

function to_rel_coords(e, rect=null) {
    if (rect === null) {
        var rect = e.target.getBoundingClientRect();
    } else {
        //console.log("Passed rect to to_rel_coords:", rect)
    }
    //console.log("Click event", e)
    //console.log("Relative coordinates:", [(e.clientX - rect.left)/rect.width, (e.clientY - rect.top)/rect.height], e, rect)
    //return [(e.pageX - rect.left)/rect.width, (e.pageY - rect.top)/rect.height]
    return [(e.clientX - rect.left)/rect.width, (e.clientY - rect.top)/rect.height];
}

document.querySelectorAll(".selectable-image").forEach((element) => {
    element.addEventListener("click", (event) => {
        select_image(element.id);

        //console.log(event);
    })
})


// interactions to add new extractor objects
var mousedown_position = [];
var measurements = []; // for tracking width, height, left, top_local
var row_counter = 0;

function build_rectangle_1(mousedown_relative_position) {
    mousedown_position = mousedown_relative_position;

    var rectangle = document.createElement("div");
    rectangle.classList.add("extractor");
    rectangle.classList.add("moving");
    rectangle.id = "entry-" + row_counter + "-rectangle"; // increase row counter when adding the table row

    container = document.querySelector(".main-image-container");
    container.appendChild(rectangle);

    rectangle.addEventListener("mouseup", (e) => {   
        // remove moving class from previously build box
        finish_rectangle();
    });

    make_draggable(rectangle);
}

function finish_rectangle() {
    // unzip cache
    width = measurements[0];
    height = measurements[1];
    left = measurements[2];
    top_local = measurements[3];

    //console.log("moseup", measurements);
    // add table row
    img = document.querySelector(".main-image");
    //console.log("top_local in mousedown", top_local, img.naturalHeight);
    top2 = [
        parseInt(left*img.naturalWidth),
        parseInt(top_local*img.naturalHeight)
    ];
    size = [
        parseInt(width*img.naturalWidth),
        parseInt(height*img.naturalHeight)
    ];
    //console.log("Passed top:", top2, size);    
    try {
        document.querySelector(".moving").classList.remove("moving");
        add_table_row(top2, size, measurements);
    } catch (error) {
        
    }
    // reset mousedown position
    mousedown_position = []
}

function build_rectangle_2(mouseup_relative_position, mi=null) {

    moseup_position = mouseup_relative_position; // relict from port

    var width = Math.abs(moseup_position[0] - mousedown_position[0]);
    var height = Math.abs(moseup_position[1] - mousedown_position[1]);
    var left = Math.min(moseup_position[0], mousedown_position[0]);
    var top_local = Math.min(moseup_position[1], mousedown_position[1]);
    measurements = [width, height, left, top_local]
    //console.log(top_local, left, width, height);

    rectangle = document.querySelector(".moving");
    var rect = mi;// e.target.getBoundingClientRect();
    rectangle.style.left = `${parseInt(left*rect.width + rect.left + window.scrollX)}px`;
    rectangle.style.top = `${parseInt(top_local*rect.height + rect.top + window.scrollY)}px`;
    //rectangle.style.left = `${parseInt(left*rect.width + rect.left)}px`;
    //rectangle.style.top = `${parseInt(top_local*rect.height + rect.top)}px`;
    rectangle.style.width = `${parseInt(width*rect.width)}px`;
    rectangle.style.height = `${parseInt(height*rect.height)}px`;

}

function build_rectangle_3() {
    // this only gets used when automatically loading the labels
    // artificially emit a mouseup event on the "moving" rectangle
    var event = new CustomEvent("mouseup");
    document.querySelector(".moving").dispatchEvent(event);
}

document.querySelector(".main-image").addEventListener("mousedown", (e) => {
    e.preventDefault()
    //mousedown_position = to_rel_coords(e);
    build_rectangle_1(to_rel_coords(e));
})
document.querySelector(".main-image-container").addEventListener("mousemove", (e) => {
    if (mousedown_position.length === 0) {
        return;
    }

    var main_image = document.querySelector(".main-image").getBoundingClientRect();

    build_rectangle_2(to_rel_coords(e, rect=main_image), mi=main_image);

})

// commit the labels to the server
function commit_labels() {
    // 1. select the data from the table
    table = document.querySelector(".label-storage"); // this is just a tbody
    data = []
    table.querySelectorAll("tr").forEach((element) => {
        data.push(get_entry_dataset(element))
    })
    console.log("Sending this data:", data)

    // 2. send the data to the server#
    fetch("/commit_labels", {        
        method: "POST",
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    }).then((res) => {
        if (res.status === 500) {
            alert("Some error on the server, most likely you forgot to add classes. Check the server output for more information.")
        } else {
            listEntry = document.getElementById(image_path);
            try {
                listEntry.classList.remove("rough");
                listEntry.classList.remove("open");
            } catch (error) {

            }
            listEntry.classList.add("exists");
        }
    })
}

function clear_data() {
    table = document.querySelector(".label-storage");

    table.querySelectorAll("tr").forEach((element) => {
        element.querySelector(".delete-field").click();
    })
}

function spawn_entry_from_relative(label) {
    table = document.querySelector(".label-storage");
    var main_image = document.querySelector(".main-image").getBoundingClientRect();

    build_rectangle_1([label.left, label.top])

    build_rectangle_2([label.left + label.width, label.top + label.height], mi=main_image);

    // release and commit
    build_rectangle_3()

    // select the class
    // in the last row of the table, since it always appends at the bottom
    table.lastChild.querySelector(".class-" + label.class).click()
    //table.children[i].querySelector(".class-" + label.class).click()
}

function load_labels() {
    fetch("/load_labels").then((res) => (res.json())).then((res) => {
        console.log("Trying to load labels from the server:", res)

        // 1. clear the table
        clear_data()

        // if labels donot exist yet, just exit.
        if (res.hasOwnProperty("state") && res.state === 404) {
            return
        }

        for (var i in res) {
            label = res[i]
            //console.log(label)
            // 2. emulate the click behaviour when placing rectangles
            // top left
            spawn_entry_from_relative(label);
        }
    })
}

// event listener stack for moving the extractors
// mostly copied from https://www.w3schools.com/howto/howto_js_draggable.asp
//var mouseup_action = null;
//var mousemove_action = null;

function make_draggable(elmnt) {
    var pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    
    elmnt.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        //e = e || window.event;
        e.preventDefault();
        // get the mouse cursor position at startup:
        pos3 = e.clientX;
        pos4 = e.clientY;
        
        document.onmouseup = closeDragElement;
        // call a function whenever the cursor moves:
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e.preventDefault();
        // calculate the new cursor position:
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        // set the element's new position:
        elmnt.style.top = (elmnt.offsetTop - pos2) + "px";
        elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
    }

    function closeDragElement() {
        // stop moving when mouse button is released:
        document.onmouseup = null;
        document.onmousemove = mouse_logger;

        // update the coordinates and canvas
        img = document.querySelector(".main-image").getBoundingClientRect();
        box = elmnt.getBoundingClientRect()
        top_local = [(box.left - img.left), (box.top - img.top)];
        size = [box.width, box.height];

        canvas = get_cropped_image(top_local, size);
        // get target
        table_row = document.getElementById(elmnt.id.replace("rectangle", "row"));
        td = table_row.querySelector(".canvas-cell");
        //console.log(td, top_local, size, elmnt, img);
        td.children[0].remove();
        td.appendChild(canvas)

        
        set_entry_dataset(table_row, {
            "top": top_local[1] / img.height,
            "left": top_local[0] / img.width,
            "width": size[0] / img.width,
            "height": size[1] / img.height
        })
    }
}

// hotkey list
document.addEventListener("keydown", (e) => {
    //console.log(e);
    if (e.key === "x") {
        // get the mouse position
        position = to_rel_coords(last_mouse_move, rect=document.querySelector(".main-image").getBoundingClientRect());

        //console.log(last_mouse_move, position);
        // spawn a default box
        label = {
            "height": parseFloat(document.getElementById("default-height").value),
            "width": parseFloat(document.getElementById("default-width").value),
            "class": "1", // default
            "top": position[1],
            "left": position[0]
        };

        spawn_entry_from_relative(label);
    }
})

let last_mouse_move = null;
function mouse_logger(e) {
    last_mouse_move = e;
}
document.addEventListener("mousemove", mouse_logger)