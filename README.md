High-level portfolio for [dbrrt.github.io](https://dbrrt.github.io/).

`repos.json` lists the repositories. Each one keeps its pages in a `docs` directory, starting at `docs/index.md`. Nested folders become sections (`docs/guide/install.md` is `/<id>/guide/install/`). `order` in the front matter sorts siblings.

A repository can mount other repositories under itself. `docs/children.json` is a `children` array. Each entry needs `id` and `repository`. `docs` defaults to `docs`. `local` is the sibling checkout name and defaults to `id`. The build publishes that child's `docs` directory at `/<parent>/<id>/`, and reads the child's own `children.json` the same way.

```json
{
  "children": [
    { "id": "wire", "repository": "dbrrt/bolt-wire", "docs": "docs" }
  ]
}
```

The Astro build in `apps/site` fetches those directories and publishes one site. A project page is `https://dbrrt.github.io/<id>/`. The list holds bolt, zorm, and graphql-zig-server. A repository with no `docs` directory is linked from the home page and keeps its own site.
