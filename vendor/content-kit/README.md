# content-kit

Teacher-page chapter kits, built on Content Canvas. One folder per chapter; libraries and Canvas once, shared by every chapter.

```
content-kit/
├── KIT-STRUCTURE.md       the settled chapter kit structure: the panel, moments, learners answer, motion, rules
├── CONTENT-CANVAS.md      the design authority: version, rules, kit component to Canvas name map
├── content-canvas/        Canvas kept with the kit (source/ sha-checked, refresh.py, archive/ of older copies; G07P2C04 pins archive/2.5.0-2026-12-02)
├── lib/                   the kits the boards are drawn with, unchanged
│   ├── column-kit/        ColumnKit 0.25.0 (ST4J1)
│   ├── sums-kit/          SumsKit 0.19.2 (ST4J3); media/ holds the river painting, the .riv files and the Rive runtime; sums-kit.css holds the steps card, folded in from target-kit.css on 2026-12-16
│   ├── teacher-page/      the teacher page runtime for G06C01 and G07P2C04 (teacher.js, teacher.css, motion.js), in Canvas's words
│   ├── g07p2c04-kit/      G07P2C04 pieces: core, point-line, lines-of-working, long-division-approach-2, Playbook skin
│   └── g06c01-kit/        G06C01 0.1.2 pieces: core, ledger, sequence-strip, growing-picture, figure-row, picture-table,
│                          virahanka-spiral, cube-to-hexagon
├── G06C01/                Patterns in Mathematics, Grade 6: the first kit built to KIT-STRUCTURE.md (see its README.md)
├── G07P2C04/              Another Peek Beyond the Point, Grade 7 (see its README.md)
└── G07P1C03/              Decimals, Grade 7
    ├── index.html         view every component of the chapter
    ├── <component>/       index.html + teacher.js, one folder each
    ├── shared/            the teacher-page driver and styles for this chapter
    ├── canvas-compare/    kit pieces beside their Canvas types
    └── CANVAS-AUDIT.md    this chapter's Canvas audit and open proposals
```

Pages load from `../../content-canvas/source/` and `../../lib/`, so serve the whole `content-kit/` folder:

```bash
python3 -m http.server 8430 --bind 127.0.0.1 --directory content-kit
```

Then open `http://localhost:8430/G06C01/`, `http://localhost:8430/G07P1C03/` or `http://localhost:8430/G07P2C04/`.

Rules: files in `lib/` and `content-canvas/source/` are not edited (page-level changes go in the chapter's `shared/`).
Any visual change waits for the design reviewer's approval. Copy law: hyphens only.
