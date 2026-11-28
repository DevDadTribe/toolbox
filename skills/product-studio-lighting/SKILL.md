---
name: product-studio-lighting
description: Light and finish realistic 3D product visuals, including phones, metallic logos, and hardware reveals. Use when creating or refining a 3D product scene or its animation; covers material response, softbox reflections, shadows, transparent composition, and rendered review. Not for ordinary UI shadows or flat illustrations.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Product studio lighting

Start from the approved product and finish. Inspect the existing materials and rendered reference before replacing them. Geometry, materials, lighting, exposure and camera together determine realism; adding a glow cannot repair an incorrectly shaped device.

For an existing model, identify the material on the surface the viewer actually sees. A metal body may be covered by a broad glass panel with a different reflection response. Separate metal rails, coated glass, lenses, antenna bands and screen pixels. Preserve verified dimensions and distinguish concept hardware from released hardware.

Use a broad soft key to reveal curvature, narrow strip reflections to define bevels, restrained fill to retain detail, and dark reflection areas to preserve graphite. Keep highlights below clipping and blacks separated from the page. Match light color and direction across the shell, camera rings, buttons and glass. A contact shadow should establish placement and soften with separation. State whether shadows are rendered, baked, or illustrated; area lights alone do not prove cast shadows exist.

For reflective metal and glass, provide an environment that contains the intended softboxes. Direct illumination and reflected light shapes serve different purposes. In Three.js, include the environment geometry within the PMREM capture near/far range; its default far plane can clip a studio authored in millimetres. Prefilter once at mount, dispose temporary resources and reuse the result during motion.

Keep the studio fixed while the object rotates so highlights travel across its surfaces. Use the existing animation clock and frame budget. Do not add a perpetual lighting loop, flicker, unrelated light sweeps, or forced scroll hijacking. Choose roughness and light size together: a bright uniform panel loses depth, while razor-sharp strips can make coated metal look like a mirror.

Keep the canvas transparent when the page background should show through. Reflection-environment color is separate from the visible scene background. Put readable, interactive screen content above the render with restrained edge reflections; never let lighting overlays intercept taps or wash out message text.

Review actual rendered rear, edge, three-quarter and front frames at matched scale. Include a short sequence or video showing the moving highlight. Check narrow touch layouts, reduced motion, context-loss fallback, reflection clipping, and interaction hit targets. Record the actual browser and device, measured animation behavior, and any physical-device gap. Code settings alone do not establish photorealism.
