🇪🇸 [[Versión en español|Actualizar a una nueva versión]]

# Update to a new version

The interface is part of the firmware. To update it, replace its files on your computer or in Home Assistant and install the firmware again. Your customization is kept.

## Which version do I have

It appears in the interface's footer. The latest one published is in [Releases](https://github.com/rapejim/ESPHome-Web-UI/releases/latest), and what changes in each one, in [[Release highlights]].

## Steps

1. **Download** the ZIP of the [latest version](https://github.com/rapejim/ESPHome-Web-UI/releases/latest).
2. **Replace** the `esphome-web-ui/` folder next to your YAML with the one in the ZIP. If you changed any file inside it, such as an example, make a copy first.
3. **Install** the firmware from ESPHome, as usual. Wi-Fi is enough: no cable needed.
4. **Reload** the page and check the version in the footer. If it is still the old one, reload without cache: Ctrl+F5 on Windows and Linux, Cmd+Shift+R on Mac.

If you use the same folder for several devices, repeat step 3 for each one.

If you cloned the repository with Git, steps 1 and 2 are `git pull`. Bear in mind that this gives you the version in development; for a published one, run `git fetch --tags` and `git checkout v1.0.0` with the number you want.

## What happens to my customization

The names, groups, order and sizes from the editor live in the ESP's memory, separate from the firmware. They are kept when you update, over Wi-Fi or USB. They are only lost if you erase the whole flash memory or press "Reset".

## What the numbers mean

In a version such as 1.2.3:

- **1 (major):** there are incompatible changes. Read the notes before updating, as you may need to edit your YAML.
- **2 (minor):** new features. You can update without changing anything.
- **3 (patch):** fixes.

## Going back to an earlier version

Download its ZIP from [Releases](https://github.com/rapejim/ESPHome-Web-UI/releases) and follow the same steps.
