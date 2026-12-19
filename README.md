# yogesh-port

Yogeshwaran M’s drivable portfolio.

Three small 3D worlds you drive around. Every place in them is a part of the resume.

| Map | Address |
| --- | --- |
| Salem Island | `/` |
| Chennai Nights | `/?map=city` |
| Moon Base | `/?map=moon` |

Switch maps with the cards on the start screen, the map panel, or by driving into a portal.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # static site in dist/

## Change things

- `src/content.js`: all resume text, links and skills. Start here.
- `src/world/maps/`: one file per map. Roads, zones, spawn points, gravity and colours through the day.
- `src/world/zones-*.js`: what stands in each zone. `zones-city.js` and `zones-moon.js` hold those two maps.
- `src/world/car.js`: the five vehicles and eight paints. The first one is the default.
- `src/world/movers.js`: anything that follows a path, such as traffic, the metro and rovers.
- `src/core/vehicle.js`: how the car drives.
- `public/`: the original resume, video, portrait, certificate, project banners and event galleries. Media paths in `src/content.js` are relative to this directory.

## Put it online

Import the folder into Vercel (it detects Vite), or upload `dist/` to any static host.

Built with Three.js and Rapier. Inspired by bruno-simon.com; all code, models and sounds here are original.
