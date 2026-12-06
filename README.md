 <p align="center">
  <img src="assets/logo.svg" width="500" alt="Madrid Unlocked — Descubre Madrid, estación a estación.">
</p>

<p align="center">
  An interactive, open-source exploration map that transforms Madrid's public transport network into a city waiting to be unlocked.
</p>

---

## About

Madrid Unlocked is a personal urban exploration map inspired by the *fog of war* mechanic in video games.

Discover new Metro stations, track your journeys and progressively reveal the areas of Madrid you have explored.

The goal is simple: experience Madrid, one station at a time.

## How it works

Every Metro station has an associated geographical territory and three possible exploration states:

- 🔒 **Locked** — You haven't visited the station yet.
- 🟡 **Passed through** — You've travelled through the station without exploring its surroundings.
- 🟢 **Unlocked** — You've entered or exited the station at street level.

As you discover new stations, their surrounding territories are revealed, gradually transforming Madrid into your own personal exploration map.

## Planned features

- Interactive geographical map of Madrid's Metro network.
- Unlockable territories using Voronoi tessellation.
- Exploration progress by station and Metro line.
- Progress tracking by neighborhood and district.
- Station search and filtering.
- Local progress tracking without registration.
- Import and export of exploration progress.
- Exploration achievements and milestones.
- Light and dark mode.
- Responsive desktop and mobile experience.

## Future possibilities

- Cercanías Madrid integration.
- Metro Ligero integration.
- Complete journey tracking.
- Personal exploration timeline.
- Shareable exploration maps.
- Discovering points of interest around stations.
- Support for other cities and public transport networks.

## Tech stack

- React
- TypeScript
- Vite
- MapLibre GL JS
- OpenFreeMap
- GeoJSON
- D3 Delaunay
- Turf.js
- GitHub Pages

## Open data

This project aims to use publicly available geographical and public transport datasets from:

- [Consorcio Regional de Transportes de Madrid (CRTM)](https://www.crtm.es/)
- [Portal de Datos Abiertos del Ayuntamiento de Madrid](https://datos.madrid.es/)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [OpenFreeMap](https://openfreemap.org/)

## Project status

Madrid Unlocked is currently in early development.

## 🤝 Contributing

Contributions, suggestions and feedback are welcome, especially from public transport enthusiasts, open-data advocates, developers and fellow Madrid explorers.

Feel free to open an issue or submit a pull request.

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

Madrid Unlocked is an independent, unofficial project and is not affiliated with Metro de Madrid or the Consorcio Regional de Transportes de Madrid.

---

<p align="center">
  <i>Una ciudad. Cientos de estaciones. Infinitas historias por descubrir.</i>
</p>

<p align="center">
  Made with 💚 in Madrid.
</p>

## GitHub Pages deployment

The Pages workflow in `.github/workflows/deploy.yml` installs locked dependencies,
then runs tests, lint, type checking and a production build. It publishes only
`dist`, using `BASE_PATH=/madrid-unlocked/` for the repository URL.

1. In GitHub, open **Settings → Pages → Build and deployment**, and select
   **GitHub Actions** as the source.
2. Review and push the workflow to `main` when ready to publish. Future pushes to
   `main` deploy automatically after checks pass. You can also run the workflow
   manually from the Actions tab on `main`.
3. The deployment job links to the published site:
   https://dorde-antic.github.io/madrid-unlocked/

To verify the same build locally:

```sh
npm ci
BASE_PATH=/madrid-unlocked/ npm run check
BASE_PATH=/madrid-unlocked/ npx vite preview
```

Open `http://localhost:4173/madrid-unlocked/`. Ordinary development with
`npm run dev` continues to use `/`. If the repository name or hosting path changes,
update `BASE_PATH` in the workflow. No API keys or extra deployment secrets are
required; deployment uses GitHub's built-in token. The Metro snapshot is bundled;
the OpenFreeMap basemap still needs an internet connection.
