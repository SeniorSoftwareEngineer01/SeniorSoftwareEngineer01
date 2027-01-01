<a href="https://seniorsoftwareengineer01.github.io/SeniorSoftwareEngineer01/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/hero-still.webp">
    <img src="assets/hero.webp" width="100%" alt="Marwan Mezouar, Software and AI Engineer. A gate of glazed zellige tiles comes apart and rebuilds itself as the layers of a language model and as a city route.">
  </picture>
</a>

## Software and AI engineer

I'm Marwan Mezouar, a software and AI engineer from Morocco. I build AI that runs where the data lives: I fine-tune and train language models, quantize and serve them locally, and put them inside real systems for documents, maps and operations. Along the way I wrote my own Rust inference engine, Arabic retrieval pipelines, and a fleet-routing optimizer that works on real roads.

**[Open the portfolio](https://seniorsoftwareengineer01.github.io/SeniorSoftwareEngineer01/)**. It opens on a 3D Moroccan gate of glazed zellige. Scroll through it and the same tiles rebuild themselves into each project, then type a word and they spell it.

### What I work on

- **AI and language models:** fine-tuning (LoRA, QLoRA) and training, datasets and evaluation, GGUF quantization, llama.cpp, Ollama, Unsloth, Arabic RAG, whisper, OCR, pgvector and agents.
- **Software engineering:** Python (FastAPI), Rust, Go, TypeScript, Laravel, Kotlin, Flutter and Unity.
- **Spatial intelligence:** PostGIS, QGIS (I contribute to its Arabic translation), MapLibre, deck.gl, OSRM, OR-Tools, and photogrammetry that fuses drone surveys with 360° ground imagery.
- **Systems:** Linux from Arch to Rocky, Docker, n8n, GitHub Actions, encrypted offline stacks and LaTeX.

<img src="assets/work.webp" width="100%" alt="Zellige tiles forming the layers of a model, a document, a city route and the word Darija">

### Selected work

| Project | What it does | Built with |
|---|---|---|
| **mod-engine** | Inference engine for Gemma 4 GGUF models that streams weights layer by layer under a small memory budget. Parser, tokenizer and quantized kernels written by hand. | Rust |
| **Wathiq** | Private AI for a company's documents: reads Arabic and French files, computes figures from the source, cites every answer, and serves phones over Wi-Fi. | llama.cpp, Qwen3.5, Kotlin |
| **Sovereign Meeting Agent** | Meeting transcription, summaries, decisions and semantic search, 100% local on a CPU. | whisper.cpp, llama.cpp, FastAPI, React |
| **Smart Bus Routing** | Route planning and live tracking for passenger fleets: 81 km instead of 151 km on a Casablanca demo day, every rider served. | ALNS, OR-Tools, OSRM, Flutter |
| **Istibyan** | Survey statistics for Windows with an Android collector and a local model that tests hypotheses written in plain words. Exports to SPSS. | Go, Android, GGUF |
| **No Paper** | Turns paper into editable files: lifts stamps and signatures, reads Arabic and French, rebuilds tables, keeps a chained audit journal. | Python, OCR, Docker |
| **Moroccan Darija data** | Dataset building for fine-tuning a model that understands and writes Darija. | Python |

Most of these repositories are private. I'm glad to walk through any of them.

<div dir="rtl">

## مهندس برمجيات وذكاء اصطناعي

أنا مروان مزوار، مهندس برمجيات وذكاء اصطناعي من المغرب. أبني ذكاءً اصطناعياً يعمل حيث توجد البيانات: أضبط النماذج اللغوية وأدرّبها، وأكمّنها وأشغّلها محلياً، ثم أدمجها في أنظمة حقيقية للوثائق والخرائط والعمليات. كتبتُ في الطريق محرّك استدلال خاصاً بلغة Rust، وخطوط استرجاع عربية، ومُحسِّناً لمسارات الأساطيل يعمل على الطرق الحقيقية.

**[افتح البورتفوليو](https://seniorsoftwareengineer01.github.io/SeniorSoftwareEngineer01/)**. يبدأ بباب مغربي ثلاثي الأبعاد من الزليج. اعبره بالتمرير، وستعيد القطع نفسها بناء كل مشروع، ثم اكتب كلمة لترسمها لك.

### مجالات عملي

- **الذكاء الاصطناعي والنماذج اللغوية:** الضبط الدقيق (LoRA وQLoRA) والتدريب، وبناء البيانات والتقييم، والكمّنة بصيغة GGUF، وllama.cpp وOllama وUnsloth، والاسترجاع المعزز العربي، وwhisper، والتعرف الضوئي، وpgvector، والوكلاء.
- **هندسة البرمجيات:** Python (FastAPI) وRust وGo وTypeScript وLaravel وKotlin وFlutter وUnity.
- **الذكاء المكاني:** PostGIS وQGIS (أساهم في تعريبه) وMapLibre وdeck.gl وOSRM وOR-Tools، ومسح فوتوغراميتري يدمج التصوير بالطائرة المسيّرة مع التصوير الأرضي بزاوية 360 درجة.
- **الأنظمة:** Linux من Arch إلى Rocky، وDocker، وn8n، وGitHub Actions، ومكدسات محلية مشفّرة، وLaTeX.

### مشاريع مختارة

- **mod-engine:** محرك استدلال بلغة Rust لنماذج Gemma 4 يقرأ الأوزان طبقةً طبقة بذاكرة صغيرة، بمحلّل ومقطِّع ونوى مكمّاة مكتوبة يدوياً.
- **وثيق:** ذكاء اصطناعي خاص بوثائق الشركة، يقرأ الملفات بالعربية والفرنسية ويحسب الأرقام من مصدرها ويذكر مصدر كل جواب.
- **Sovereign Meeting Agent:** تفريغ الاجتماعات وتلخيصها والبحث الدلالي فيها، محلياً بالكامل على المعالج.
- **Smart Bus Routing:** تخطيط مسارات الأساطيل وتتبعها: 81 كم بدل 151 كم في يوم تجريبي بالدار البيضاء.
- **استبيان:** إحصاء الاستبيانات على ويندوز مع جامع أندرويد ونموذج محلي يختبر الفرضيات، وتصدير إلى SPSS.
- **No Paper:** تحويل الورق إلى ملفات قابلة للتعديل مع فصل الأختام والتوقيعات وقراءة العربية والفرنسية.
- **بيانات الدارجة المغربية:** بناء مجموعة بيانات لضبط نموذج يفهم الدارجة ويكتبها.

أغلب هذه المستودعات خاصة، ويسعدني أن أعرض أياً منها.

</div>

<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.ar.md">العربية</a> &nbsp;·&nbsp; <a href="tools/">How the images are made</a>
</p>
