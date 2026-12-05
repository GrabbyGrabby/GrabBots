# GrabBots — 3D Animated Motion Video & Look-Dev Prompt Pack

**Brand Anchor & Palette:**
- **Vanilla Cream:** `#F0E7D5` (open warm key studio surfaces)
- **Obsidian:** `#0A0A0C` (anodized hardware, visors, high-contrast cards)
- **Soft Lilac:** `#DDD2FF` / `#C084FC` (rim glow, compute core, tape energy)
- **Typography:** Poppins (Light `300` / Regular `400` / Medium `500`), crisp white text/pills on Obsidian, black text on Vanilla Cream
- **Signature Mark:** Cursor-tracking `EyeTracker` slanted white eyes inside a dark chamfered display

---

## 1. Short & Eye-Catcher Kinetic Copy (Beat Sheet)

Target **1.2s–1.8s per beat** with `cubic-bezier(0.16, 1, 0.3, 1)` Expo-Out slide typography:

| Beat | Kinetic Title | Sub-beat / Value Prop |
| :--- | :--- | :--- |
| **01 · Hook** | **meet GrabBots.** | *The free Grok Bot alternative — on your own AI.* |
| **02 · Squad** | **A crew, not a chatbot.** | *Distinct helpers sharing files, memory & one workspace.* |
| **03 · BYOS** | **Bring the AI you pay for.** | *Claude · ChatGPT · Gemini · Grok · Ollama (Local LLM).* |
| **04 · Hot-Swap** | **Swap models. Keep everything.** | *Change any bot's brain mid-task — chats & memory stay intact.* |
| **05 · Connectors** | **52+ apps & MCP tools.** | *Gmail · Slack · GitHub · Notion · Linear · Figma · Stripe.* |
| **06 · Outro** | **Your squad. Your machine.** | *Windows · Linux · QR-Paired Android APK.* |

---

## 2. Blender 3D Scene, Look-Dev & Motion Specification

### Visual Aesthetic
3D tactile realism blending soft plush fuzzy textures with CNC brushed anodized titanium, frosted borosilicate glass, micro-LED `EyeTracker` displays, and glowing modular model cores.

### Bot Avatar Archetypes
1. **Controller Bot (Plush Cobalt)**
   - **Shader:** Principled Hair BSDF (`roughness: 0.68`, `sheen_weight: 0.85`) over Geometry Nodes curve tufts with subtle `0.4 Hz` turbulence sway.
   - **Visor:** Flush curved Gorilla-glass (`IOR: 1.52`) over deep obsidian OLED (`#0A0A0C`) with animated white `EyeTracker` eyes.
2. **Squircle / Cursor Bot (Brushed Titanium)**
   - **Shader:** Principled BSDF (`Metallic: 1.0`, `Roughness: 0.24`, `Anisotropic: 0.65`, micro-edge bevel `0.8 mm`) with subtle finger/desk wear roughness map.
   - **Feature:** Motorized dorsal compute bay with micro-rails and pogo-pin magnetic latch.
3. **Capsule / Drop Bot (Frosted Glass & Lilac Core)**
   - **Shader:** Refractive frosted glass (`Transmission: 0.94`, `Roughness: 0.08`, `IOR: 1.52`) housing an internal glowing Soft Lilac (`#C084FC`) volumetric reactor and fine gold micro-traces.
4. **Bull / Critter Helper (Warm Tangerine Plush)**
   - **Material:** Short velvety plush fur with rounded soft horns and bouncy secondary ear/fur inertia while typing.

### Studio Lighting & Color Management
- **Renderer:** Blender 4.x Cycles X / Octane (AgX — *Punchy* contrast view transform)
- **Key Light:** Large Warm Cream (`5200K`, `#F0E7D5`) overhead-left softbox (`45°`)
- **Rim Lights:** Electric Lilac (`#C084FC`) + Crisp Cyan (`#38BDF8`) strip lights carving fur edges and glass bevels
- **Compositor Glare:** `Fog Glow` (`threshold: 1.4`, `mix: 0.08`) restricted cleanly to OLED eyes and plugged-in model drives

### UI/UX Kinetic Easing Curves
- **Modular Core Snap (Mechanical):** Magnetic detent overshoot (`cubic-bezier(0.22, 1.4, 0.36, 1)`)
- **Spatial Glass Cards (UI):** Rounded `28px` dark frosted panels (`backdrop blur`, `1px` specular `#FFFFFF1A` edge) sliding in via Expo-Out (`cubic-bezier(0.16, 1, 0.3, 1)`)

---

## 3. Hero Image Prompts (Midjourney v6.1 / Flux Pro / Imagen 3)

### Prompt 1 — *The GrabBots Squad Assembled (Studio Hero)*
```text
A senior Blender Cycles 8K studio product render of three ultra-tactile, miniature desktop AI bots arranged on a dark matte walnut desk beside a minimalist mechanical keyboard. Left: a cute rounded controller-shaped bot covered in soft, hyper-detailed electric-cobalt plush fur with a glossy obsidian glass face and expressive glowing white OLED EyeTracker eyes. Center: a CNC-machined brushed titanium squircle-shaped bot with chamfered edges, subtle wear, and a curved OLED eye visor angled toward camera. Right: a translucent frosted-glass capsule bot revealing an illuminated lavender-violet (#C084FC) core and fine gold micro-circuitry inside. Behind the center bot, a sleek translucent quartz drive etched "Llama-3 / Custom Model" with warm glowing contact pins clicks halfway into a magnetic back dock. Warm cream studio key light (#F0E7D5), soft lilac rim separation, shallow depth of field, shot on 50mm f/1.8 anamorphic prime, AgX filmic color grading, realistic surface micro-imperfections, zero plastic CGI look, photorealistic 8K. --ar 16:9
```

### Prompt 2 — *Modular AI Plugin Action (Extreme Macro)*
```text
Extreme macro studio photograph, 100mm f/2.8 macro lens, tight close-up of a miniature brushed-aluminum desktop bot's dorsal back bay sliding smoothly open on precision micro-rails. Inside: dark obsidian PCB, miniature mechanical brass/steel precision gears, exposed copper heat-pipes, and glowing neon lilac-blue SMD circuitry. Floating 2mm above a magnetic pogo-pin slot is a tiny sleek silver and sapphire-glass micro-chip labeled "Local LLM" snapping into place with a subtle volumetric flare of light. Crisp ambient occlusion in mechanical crevices, fine surrounding plush fibers, micro-dust motes caught in studio rim light, tactile hardware realism, Blender Octane photorealistic render, 8K. --ar 16:9
```

---

## 4. Animated Motion & Video Prompts (Runway Gen-3 / Kling 1.6 / Sora / Veo)

### Motion Video Prompt 1 — *Assembling the AI Squad* (`16:9` · 5s · 24fps · Smooth Dolly In)
```text
Cinematic 3D CGI product commercial, Blender Cycles quality, 24fps, smooth weighted Steadicam dolly-in on a 50mm lens across a dark walnut modern tech desk bathed in warm cream (#F0E7D5) ambient studio light. Three distinct, cute, ultra-realistic 3D AI agent bots come alive: an electric-blue fluffy plush critter-bot, a brushed-titanium metallic robot with expressive slanted white OLED eyes on a pitch-black visor, and a translucent glass sphere bot glowing softly inside. Their digital eyes dart together in sync toward a hovering glowing purple glass AI model drive labeled "BYOS". The metallic bot smoothly lifts and snaps the glowing module into the fluffy bot's magnetic back port with a crisp mechanical recoil and an outward ripple of lilac light across its fur; the fluffy bot's visor lights up with crisp glowing code matrix symbols and blinks happily. Photorealistic fur dynamics, realistic glass caustics, shallow depth of field, smooth exponential ease-out camera stop, photorealistic 8K render.
```

### Motion Video Prompt 2 — *Agent Task Collaboration & 52+ Connectors* (`16:9` · 5s · 24fps · Orbit Camera)
```text
High-end UI/UX 3D animation showcase, slow 20-degree orbital camera arc on an 85mm telephoto lens. Four miniature tactile AI bots collaborate around a sleek dark obsidian desk where crisp translucent spatial UI glass cards float in mid-air above a compact mechanical keypad—displaying clean white Poppins typography and modern icons for GitHub, Slack, Gmail, and Notion. An orange plush horned critter-bot types rapidly on tiny backlit keycaps causing natural fur bounce; a glass-hulled bot uses a soft volumetric light beam pointer to smoothly slide and lock holographic workflow blocks into alignment; when the workflow completes green, two teammate bots lean in and high-five with a tiny warm sparkle burst. Dynamic tactile textures, realistic plush fur sway, editorial minimalist studio lighting, shallow depth of field background blur, 24fps cinematic motion.
```

### Motion Video Prompt 3 — *Local Model Plug-and-Play* (`9:16` Vertical or `16:9` Wide · 4s · 24fps · Macro Rack Focus)
```text
Extreme close-up macro 3D motion shot, 65mm macro lens with cinematic rack focus pull from background blur onto the visor. An articulated brushed-steel micro-arm gently lowers and inserts a sleek luminous silver-and-glass micro-core into the flush magnetic recess on the crown of a rounded, plush-furred desktop AI bot. On magnetic contact: miniature cooling vents cycle open, a gentle breeze ripples the bot's soft cobalt fur tufts, and its curved obsidian glass visor flickers to life—displaying animated slanted EyeTracker eyes settling into a warm smile beside live scrolling code streams. Realistic frosted glass reflections, volumetric cream and soft lilac studio light rays, micro-chamfered metal highlights, buttery 24fps cadence.
```

---

## 5. Audio / SFX Foley Timing Sheet

- **00:00–00:01.5 (Eye Saccade & Dolly):** Soft airy vinyl room tone + subtle dual *micro-servo* eye focus ticks.
- **00:01.8 (Drive Snap — Shot 1 & Shot 3):** Tight tactile *MagSafe ceramic clack* layered with an `80 Hz` sub-bass pulse + airy breath of fan spin-up.
- **00:02.5–00:04.2 (Collaboration — Shot 2):** Tactile lubed PBT *thock* keystrokes + translucent glass card *whoosh* + warm harmonic chord (`C#m9`) resolution chime on task completion.
