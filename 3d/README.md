# The 3D button on the Home page

| File | What it is |
| --- | --- |
| `src/assets/3d/home-button.glb` | The model the site shows. Open and edit this one. |
| `3d/build-home-button.mjs` | Rebuilds that file from the purchased pack and the R logo. |
| `src/home/homeObjectScene.js` | Camera angle and close-up, soft focus, lid angle, button travel, lights and springs. |
| `src/home/depthOfField.js` | The soft-focus effect itself. |

## Edit it in a 3D app

1. Import `src/assets/3d/home-button.glb` (Blender: File > Import > glTF 2.0).
2. Change the shape, colors or logo. `Head` holds the button box (`Body`,
   `Cover`, `Button`, `Logo`, `MountPlate`) and `Stand` holds the `Post`,
   `Bracket`, `BasePlate` and bolts. Keep the names `Cover` and `Button`: the
   site animates them.
   Leave the `Cover` origin on its hinge.
3. Export as glTF Binary (.glb) over the same file.

## Change it in code

Part colors, logo size and the stand's tilt and sizes are at the top of `build-home-button.mjs`. Then run:

```bash
node 3d/build-home-button.mjs
```

This replaces `home-button.glb`, including edits made in a 3D app.

## License

The original pack stays on this computer (it is in `.gitignore`). Its license
allows commercial use in projects but not redistributing the original models.
