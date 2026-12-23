# FORMA Python API (Mesh Engine 1.5). Runs inside Pyodide in a background worker.
# Everything you do is recorded and applied to the scene in ONE step when the script finishes without an error.
import json, math, sys
from pyodide.ffi import to_js
from js import FORMA_LIB, Object

def _tojs(x):
    return to_js(x, dict_converter=Object.fromEntries)

def _topy(x):
    return x.to_py() if hasattr(x, "to_py") else x

def _vec(v, d):
    if v is None:
        return [float(d[0]), float(d[1]), float(d[2])]
    return [float(v[0]), float(v[1]), float(v[2])]

def _mesh_in(m):
    return {"v": [[float(c) for c in p] for p in m["v"]], "f": [[int(i) for i in q] for q in m["f"]], "s": bool(m.get("s", False))}

def _check_mesh(v, f, what="mesh"):
    n = len(v)
    if n < 3 or len(f) < 1:
        raise ValueError(what + " needs at least 3 vertices and 1 face")
    for p in v:
        if len(p) != 3 or not all(math.isfinite(c) for c in p):
            raise ValueError(what + ": every vertex must be [x, y, z] with finite numbers")
    for q in f:
        if len(q) < 3 or len(q) > 16:
            raise ValueError(what + ": every face needs 3 to 16 vertex indices (split bigger faces)")
        for i in q:
            if not (0 <= i < n):
                raise ValueError(what + ": face index " + str(i) + " is out of range (0 to " + str(n - 1) + ")")

class Voxels:
    """Voxel grid (whole-number cells, Y up). color = palette index or "#rrggbb". Every build method returns the grid so calls chain."""

    def __init__(self, palette=None, _g=None):
        self._g = _g if _g is not None else FORMA_LIB.VX.Grid.new(_tojs(list(palette)) if palette else None)

    @property
    def size(self):
        return int(self._g.size)

    @property
    def palette(self):
        return list(self._g.palette.to_py())

    def _do(self, name, *args):
        getattr(self._g, name)(*args)
        return self

    def set(self, x, y, z, color=0): return self._do("set", x, y, z, color)
    def erase(self, x, y, z): return self._do("erase", x, y, z)
    def has(self, x, y, z): return bool(self._g.has(x, y, z))
    def box(self, x0, y0, z0, x1, y1, z1, color=0, hollow=False): return self._do("box", x0, y0, z0, x1, y1, z1, color, hollow)
    def sphere(self, cx, cy, cz, r, color=0, hollow=False): return self._do("sphere", cx, cy, cz, r, color, hollow)
    def ellipsoid(self, cx, cy, cz, rx, ry, rz, color=0, hollow=False): return self._do("ellipsoid", cx, cy, cz, rx, ry, rz, color, hollow)
    def cylinder(self, cx, y0, cz, r, h, color=0, axis="y"): return self._do("cylinder", cx, y0, cz, r, h, color, axis)
    def line(self, x0, y0, z0, x1, y1, z1, color=0): return self._do("line", x0, y0, z0, x1, y1, z1, color)
    def mirror(self, axis="x"): return self._do("mirror", axis)
    def move(self, dx=0, dy=0, dz=0): return self._do("move", dx, dy, dz)
    def carve(self, x0, y0, z0, x1, y1, z1): return self._do("carve", x0, y0, z0, x1, y1, z1)
    def paint(self, color, *box): return self._do("paint", color, *box)

    def to_list(self):
        return _topy(self._g.voxels())


class Forma:
    """The `forma` object. Meshes are dicts: {"v": [[x,y,z],...], "f": [[i,j,k,...],...], "s": smooth_bool}."""

    def _load(self, snap):
        self._ops = []
        self._parts = {p["id"]: p for p in snap["parts"]}
        self._joints = list(snap.get("joints", []))
        self._next = int(snap["nid"])
        self._jnext = max([j.get("id", 0) for j in self._joints] + [0]) + 1
        self.scene_name = snap.get("name", "")

    # ---------------------------------------------------------------- scene
    def parts(self):
        """List of the parts in the scene: dicts with id, name, shape, pos, rot, size, color (no mesh data)."""
        out = []
        for p in self._parts.values():
            q = {k: v for k, v in p.items() if k != "mesh"}
            if p.get("mesh"):
                q["vertices"] = len(p["mesh"]["v"]); q["faces"] = len(p["mesh"]["f"])
            out.append(q)
        return out

    def get_mesh(self, part_id):
        """The mesh dict of a mesh part (local coordinates, before pos/rot/size)."""
        p = self._parts.get(part_id)
        if not p or not p.get("mesh"):
            raise ValueError("part " + str(part_id) + " is not a mesh part")
        return json.loads(json.dumps(p["mesh"]))

    def _add(self, p, mat, tr):
        pid = self._next
        self._next += 1
        p["id"] = pid
        p["u"] = 0
        if mat:
            p["mat"] = mat
        if tr is not None:
            p["tr"] = float(tr)
        self._parts[pid] = p
        self._ops.append({"op": "add", "part": p})
        return pid

    def add_part(self, shape="block", name=None, pos=(0, 2, 0), size=(4, 1, 2), color="#a0a0a0", rot=(0, 0, 0), mat=None, tr=None):
        """Primitive part: shape is block, ball, cyl, wedge or corner. pos is the CENTER, units are studs, Y is up."""
        if shape not in ("block", "ball", "cyl", "wedge", "corner"):
            raise ValueError("shape must be block, ball, cyl, wedge or corner (use add_mesh for anything else)")
        return self._add({"name": name or shape.title(), "shape": shape, "pos": _vec(pos, (0, 0, 0)), "rot": _vec(rot, (0, 0, 0)), "size": _vec(size, (1, 1, 1)), "color": str(color)}, mat, tr)

    def add_mesh(self, vertices=None, faces=None, mesh=None, name="Mesh", color="#a0a0a0", pos=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), smooth=None, mat=None, tr=None):
        """Custom mesh from raw geometry (or a mesh dict). Faces are counter-clockwise seen from outside. Returns the part id."""
        if mesh is not None:
            vertices, faces = mesh["v"], mesh["f"]
            if smooth is None:
                smooth = mesh.get("s", False)
        if vertices is None or faces is None:
            raise ValueError("add_mesh needs vertices and faces (or mesh=...)")
        _check_mesh(vertices, faces, name)
        m = {"v": [[round(float(c), 5) for c in p] for p in vertices], "f": [[int(i) for i in q] for q in faces], "s": bool(smooth)}
        return self._add({"name": str(name), "shape": "mesh", "mesh": m, "pos": _vec(pos, (0, 0, 0)), "rot": _vec(rot, (0, 0, 0)), "size": _vec(size, (1, 1, 1)), "color": str(color)}, mat, tr)

    def add_shape(self, kind, name=None, color="#a0a0a0", pos=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), smooth=None, mat=None, tr=None, **params):
        """Ready-made generator mesh, e.g. add_shape("gear", teeth=12, color="#888"). See forma.kinds()."""
        m = self.shape(kind, **params)
        return self.add_mesh(mesh=m, name=name or kind, color=color, pos=pos, rot=rot, size=size, smooth=smooth, mat=mat, tr=tr)

    def update(self, part_id, **fields):
        """Change fields of a part: name, color, pos, rot, size, mat, tr (transparency 0-1), hid, mesh=..."""
        p = self._parts.get(part_id)
        if not p:
            raise ValueError("no part with id " + str(part_id))
        for k, v in list(fields.items()):
            if k in ("pos", "rot", "size"):
                v = _vec(v, (0, 0, 0))
            if k == "mesh":
                _check_mesh(v["v"], v["f"], p.get("name", "mesh")); v = _mesh_in(v)
            p[k] = v
            fields[k] = v
        self._ops.append({"op": "update", "id": part_id, "fields": fields})

    def remove(self, part_id):
        self._parts.pop(part_id, None)
        self._ops.append({"op": "remove", "id": part_id})

    def clear(self):
        """Delete every part and joint (only when the user asked to start over)."""
        self._parts = {}
        self._joints = []
        self._ops.append({"op": "clear"})

    def joint(self, parent, child, pivot, name=None):
        """Rig joint (Motor6D) at world position pivot between two PRIMITIVE parts (not meshes)."""
        j = {"id": self._jnext, "a": parent, "b": child, "p": _vec(pivot, (0, 0, 0))}
        if name:
            j["n"] = str(name)
        self._jnext += 1
        self._joints.append(j)
        self._ops.append({"op": "joint", "joint": j})
        return j["id"]

    def select(self, *ids):
        self._ops.append({"op": "select", "ids": [int(i) for i in ids]})

    # ---------------------------------------------------------------- generators (JavaScript Mesh Engine)
    def kinds(self):
        return list(FORMA_LIB.FG.KINDS)

    def shape(self, kind, **params):
        """Mesh dict of a ready-made generator (gear, rounded_box, capsule, stairs, arch, wheel, rock, ...)."""
        return _topy(FORMA_LIB.FG.make(kind, _tojs(params)))

    def lathe(self, profile, segments=16, smooth=True, loop=False, caps=True):
        """Spin a profile [[radius, y], ...] around the Y axis."""
        return _topy(FORMA_LIB.FG.lathe(_tojs(profile), int(segments), bool(smooth), bool(loop), bool(caps)))

    def loft(self, rings, smooth=False, closed=False, caps=True):
        """Skin through rings: each ring is a list of [x, y, z] points with the same point count."""
        return _topy(FORMA_LIB.FG.loft(_tojs(rings), bool(smooth), bool(closed), bool(caps)))

    def sweep(self, path, profile, scales=None, closed=False, smooth=True):
        """Extrude a 2D profile [[x, y], ...] along a 3D path [[x, y, z], ...]."""
        return _topy(FORMA_LIB.FG.sweep(_tojs(path), _tojs(profile), _tojs(scales) if scales is not None else None, bool(closed), bool(smooth)))

    def ops(self):
        """Names of the Blender-style mesh operations for forma.op()."""
        return list(FORMA_LIB.BL.OP_NAMES)

    def op(self, mesh, name, **opts):
        """Blender-style operation on a mesh dict, e.g. op(m, "subdivide", levels=1), op(m, "mirror", axis="x"), op(m, "bevel", amount=0.1)."""
        o = dict(opts)
        o["op"] = name
        return _topy(FORMA_LIB.BL.runOp(_tojs(_mesh_in(mesh)), _tojs(o), _tojs({})))

    def stats(self, mesh):
        """Vertices, edges, faces, triangles, open edges, loose parts, closed?"""
        return _topy(FORMA_LIB.FE.meshStats(_tojs(_mesh_in(mesh))))

    def unwrap(self, target, mode="smart", **opts):
        """UV-wrap a part id (applied to the scene) or a mesh dict (returns the mesh with .uv). Modes: smart, cube, cylinder, sphere, planar, lightmap."""
        spec = dict(opts)
        spec["mode"] = mode
        if isinstance(target, dict):
            m = _mesh_in(target)
            return _topy(FORMA_LIB.FE.unwrap(_tojs(m), _tojs(spec)))
        p = self._parts.get(target)
        if not p:
            raise ValueError("no part with id " + str(target))
        if p.get("shape") != "mesh":
            raise ValueError("only mesh parts can be UV wrapped")
        p["uvmap"] = spec
        self._ops.append({"op": "update", "id": target, "fields": {"uvmap": spec}})

    # ---------------------------------------------------------------- pure Python mesh helpers
    def box(self, w=1, h=1, d=1):
        x, y, z = w / 2, h / 2, d / 2
        v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]
        f = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]]
        return {"v": v, "f": f, "s": False}

    def cylinder(self, radius=1, height=2, segments=12, caps=True):
        n = max(3, int(segments)); h = height / 2
        v = [[radius * math.cos(2 * math.pi * i / n), -h, radius * math.sin(2 * math.pi * i / n)] for i in range(n)]
        v += [[p[0], h, p[2]] for p in v[:n]]
        f = [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
        if caps:
            for i in range(1, n - 1):
                f.append([n, n + i + 1, n + i]); f.append([0, i, i + 1])
        return {"v": v, "f": f, "s": False}

    def sphere(self, radius=1, segments=16, rings=10):
        n, r = max(3, int(segments)), max(2, int(rings)); v = [[0, radius, 0]]
        for j in range(1, r):
            a = math.pi * j / r
            for i in range(n):
                b = 2 * math.pi * i / n
                v.append([radius * math.sin(a) * math.cos(b), radius * math.cos(a), radius * math.sin(a) * math.sin(b)])
        v.append([0, -radius, 0]); f = []
        for i in range(n):
            f.append([0, 1 + (i + 1) % n, 1 + i])
        for j in range(r - 2):
            for i in range(n):
                a, b, c, d = 1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j + 1) * n + (i + 1) % n, 1 + (j + 1) * n + i
                f.append([a, b, c, d])
        last = len(v) - 1
        for i in range(n):
            f.append([last, last - n + i, last - n + (i + 1) % n])
        return {"v": v, "f": f, "s": True}

    def translate(self, m, d):
        return {"v": [[p[0] + d[0], p[1] + d[1], p[2] + d[2]] for p in m["v"]], "f": [list(q) for q in m["f"]], "s": m.get("s", False)}

    def scale(self, m, s):
        sx, sy, sz = (s, s, s) if isinstance(s, (int, float)) else s
        out = {"v": [[p[0] * sx, p[1] * sy, p[2] * sz] for p in m["v"]], "f": [list(q) for q in m["f"]], "s": m.get("s", False)}
        if sx * sy * sz < 0:
            out["f"] = [q[::-1] for q in out["f"]]
        return out

    def rotate(self, m, degrees, axis="y"):
        a = math.radians(degrees); c, s = math.cos(a), math.sin(a)
        def r(p):
            x, y, z = p
            if axis == "x": return [x, y * c - z * s, y * s + z * c]
            if axis == "y": return [x * c + z * s, y, -x * s + z * c]
            return [x * c - y * s, x * s + y * c, z]
        return {"v": [r(p) for p in m["v"]], "f": [list(q) for q in m["f"]], "s": m.get("s", False)}

    def merge(self, *meshes):
        v, f, off, s = [], [], 0, False
        for m in meshes:
            v += [list(p) for p in m["v"]]; f += [[i + off for i in q] for q in m["f"]]; off += len(m["v"]); s = s or m.get("s", False)
        return {"v": v, "f": f, "s": s}

    def mirror(self, m, axis="x"):
        """Mesh plus its mirror image across the origin plane of that axis."""
        k = {"x": 0, "y": 1, "z": 2}[axis]
        mv = [[(-c if i == k else c) for i, c in enumerate(p)] for p in m["v"]]
        return self.merge(m, {"v": mv, "f": [q[::-1] for q in m["f"]], "s": m.get("s", False)})

    # ---------------------------------------------------------------- voxels (Voxel Engine) and Blender-style finishing
    def voxels(self, palette=None):
        """New voxel grid: g = forma.voxels(["#c0392b", "#f1c40f"]); g.box(0,0,0,3,2,3,0).sphere(1,4,1,2,1); forma.add_voxels(g, scale=0.5)"""
        return Voxels(palette)

    def voxelize(self, mesh, size=0.25, fill=True, color=0, max_voxels=200000):
        """Turn a mesh dict into a Voxels grid (size = voxel edge in mesh units, fill = solid inside)."""
        vox = FORMA_LIB.VX.voxelize(_tojs(_mesh_in(mesh)), size, _tojs({"fill": bool(fill), "color": int(color), "maxVoxels": int(max_voxels)}))
        return Voxels(_g=FORMA_LIB.VX.gridFrom(vox, _tojs(["#c8c8c8"])))

    def voxel_mesh(self, vox, scale=1, greedy=True, center=False, origin=(0, 0, 0)):
        """One mesh dict from voxels (greedy meshing, ignores colours). Use add_voxels for coloured builds."""
        lst = vox.to_list() if isinstance(vox, Voxels) else vox
        r = FORMA_LIB.VX.meshFromVoxels(_tojs(lst), _tojs({"scale": scale, "greedy": bool(greedy), "center": bool(center), "origin": list(origin)}))
        return _topy(r.mesh)

    def add_voxels(self, vox, scale=1, greedy=True, center=False, pos=(0, 0, 0), name="Voxels", origin=(0, 0, 0)):
        """Add a voxel grid to the scene: one mesh part per palette colour, all lined up. Returns the list of part ids."""
        lst = vox.to_list() if isinstance(vox, Voxels) else vox
        pal = vox.palette if isinstance(vox, Voxels) else ["#c8c8c8"]
        parts = _topy(FORMA_LIB.VX.toParts(_tojs(lst), _tojs(pal), _tojs({"scale": scale, "greedy": bool(greedy), "center": bool(center), "origin": list(origin)})))
        return [self.add_mesh(mesh=p["mesh"], name=name + " " + p["color"], color=p["color"], pos=pos) for p in parts]

    def smooth_mesh(self, mesh, levels=1, shade=True):
        """Catmull-Clark subdivision (Blender Subdivision Surface) plus smooth shading: turns a coarse cage into a smooth organic shape."""
        m = _topy(FORMA_LIB.BL.runOp(_tojs(_mesh_in(mesh)), _tojs({"op": "catmull_clark", "levels": int(levels)}), _tojs({})))
        m["s"] = bool(shade)
        return m

    def boolean(self, a, b, mode="difference"):
        """Boolean between two mesh dicts in the same space: mode = union, difference or intersect."""
        return _topy(FORMA_LIB.BL.boolean(_tojs(_mesh_in(a)), _tojs(_mesh_in(b)), _tojs({"mode": mode, "op": mode})))

    def bm(self, mesh, name, **opts):
        """Better Mesh style operation. Same as op(): bevel, inset, extrude, subdivide, catmull_clark, loop_cut, bridge, array, solidify, decimate, shade ..."""
        return self.op(mesh, name, **opts)

    # ---------------------------------------------------------------- render pro (applied after the script finishes)
    def _ext(self, fn, **args):
        self._ops.append({"op": "ext", "fn": fn, "args": args})

    def render(self, **cfg):
        """Viewport look: mode, env, bg, ground, tone, exposure, envIntensity, ambient, key/fill/rim (dict or number), pixelRatio, shadows. See look() for one-call setups."""
        self._ext("render", **cfg)

    def look(self, name, **overrides):
        """One-call look: showroom, studio_light, studio_dark, outdoor, sunset, night, overcast, flat."""
        self._ext("look", name=name, overrides=overrides)

    def light(self, **cfg):
        """Lights only: key, fill, rim ({intensity,color,azimuth,elevation} or number), ambient, exposure, envIntensity, tone."""
        self._ext("light", **cfg)

    def camera(self, **cfg):
        """Live camera: view (front|back|left|right|top|three_quarter|iso), yaw, pitch, distance, target, fov, fit=True."""
        self._ext("camera", **cfg)

    def material(self, sel, preset=None, **spec):
        """PBR on parts. sel = id, list of ids or 'name regex'. preset e.g. car_paint, chrome, glass, rubber, emissive_red, carbon_fiber. Extra: color, metalness, roughness, clearcoat, clearcoatRoughness, opacity, emissive, emissiveIntensity, envMapIntensity."""
        if preset:
            spec["preset"] = preset
        self._ext("material", ids=sel, spec=spec)

    def ground(self):
        """Drop the whole scene so its lowest point sits at y=0."""
        self._ext("ground")

    def center(self):
        """Centre the scene on x/z."""
        self._ext("center")

    def scale_all(self, factor):
        self._ext("scaleAll", f=factor)

    # ---------------------------------------------------------------- internals
    def _end_json(self):
        return json.dumps({"ops": self._ops})


forma = Forma()
sys.modules["forma"] = forma
