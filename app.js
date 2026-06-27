document.addEventListener("DOMContentLoaded", () => {
    // -------------------------------------------------------------
    // Core Layout & Panel Routing State
    // -------------------------------------------------------------
    const railButtons = document.querySelectorAll(".rail-button[data-panel]");
    const panels = document.querySelectorAll(".tab-panel");
    const footerControls = document.querySelector(".controls");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const progressFill = document.getElementById("progressFill");
    const footerMeter = document.getElementById("footerMeter");
    const themeBtn = document.getElementById("themeBtn");
    
    // Side Panel elements
    const sidePanel = document.getElementById("sidePanel");
    const panelTitle = document.getElementById("panelTitle");
    const panelEyebrow = document.getElementById("panelEyebrow");
    const panelBody = document.getElementById("panelBody");
    const closePanelBtn = document.getElementById("closePanel");

    let activePanelId = "dashboard-panel";
    let activeAnimationId = null; // for canvas visual animations
    const confidenceStore = {}; // stores Q&A index confidence status

    function switchPanel(panelId) {
        activePanelId = panelId;
        
        // Toggle panel display
        panels.forEach(p => {
            if (p.id === panelId) {
                p.classList.add("active");
            } else {
                p.classList.remove("active");
            }
        });

        // Toggle rail buttons active state
        railButtons.forEach(btn => {
            if (btn.getAttribute("data-panel") === panelId) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        // Update footer control visibility and state
        updateFooterControls();

        // Specific redraw triggers for canvas components
        if (panelId === "simulator-panel") {
            const activeTabBtn = document.querySelector(".sim-tab-btn.active");
            if (activeTabBtn) {
                const activeTab = activeTabBtn.getAttribute("data-sim-tab");
                setTimeout(() => triggerSimRedraw(activeTab), 50);
            } else {
                setTimeout(drawRayDiagram, 50);
            }
        }
    }

    // Bind Rail Buttons (except themeBtn which is handled separately)
    railButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            switchPanel(btn.getAttribute("data-panel"));
        });
    });

    // -------------------------------------------------------------
    // Premium Themes Switcher Logic (5 custom themes)
    // -------------------------------------------------------------
    const themes = [
        { id: "royal", name: "Royal Indigo", class: "royal" },
        { id: "cyber", name: "Cyberpunk Neon", class: "cyber" },
        { id: "forest", name: "Forest Emerald", class: "forest" },
        { id: "gold", name: "Golden Premium", class: "gold" },
        { id: "black", name: "Obsidian Slate", class: "black" }
    ];

    themeBtn.addEventListener("click", () => {
        // Toggle/Open Side Drawer
        openSideDrawer("Customize UI", "Theme Switcher");
        
        let html = '<div class="theme-list">';
        themes.forEach(t => {
            const isActive = document.body.getAttribute("data-theme") === t.id;
            html += `
                <div class="theme-option ${isActive ? 'active' : ''}" data-theme-id="${t.id}">
                    <span class="theme-name">${t.name}</span>
                    <div class="theme-swatch ${t.class}"></div>
                </div>
            `;
        });
        html += '</div>';
        panelBody.innerHTML = html;

        // Bind clicks on theme selectors
        const options = panelBody.querySelectorAll(".theme-option");
        options.forEach(opt => {
            opt.addEventListener("click", () => {
                const selectedTheme = opt.getAttribute("data-theme-id");
                document.body.setAttribute("data-theme", selectedTheme);
                localStorage.setItem("study_companion_theme", selectedTheme);
                
                // Update active classes
                options.forEach(o => o.classList.remove("active"));
                opt.classList.add("active");
            });
        });
    });

    // Load stored theme
    const savedTheme = localStorage.getItem("study_companion_theme");
    if (savedTheme && themes.some(t => t.id === savedTheme)) {
        document.body.setAttribute("data-theme", savedTheme);
    }

    // -------------------------------------------------------------
    // Sliding Drawer Panel Core Functions
    // -------------------------------------------------------------
    function openSideDrawer(eyebrow, title) {
        stopVisualAnimation(); // stop any active visual canvas loops
        panelEyebrow.textContent = eyebrow;
        panelTitle.textContent = title;
        sidePanel.classList.add("open");
        sidePanel.setAttribute("aria-hidden", "false");
    }

    function closeSideDrawer() {
        sidePanel.classList.remove("open");
        sidePanel.setAttribute("aria-hidden", "true");
        stopVisualAnimation();
    }

    closePanelBtn.addEventListener("click", closeSideDrawer);

    function stopVisualAnimation() {
        if (activeAnimationId) {
            cancelAnimationFrame(activeAnimationId);
            activeAnimationId = null;
        }
    }

    // -------------------------------------------------------------
    // Premium Feature 1: Speech Synthesis (Hinglish Audio Explainer)
    // -------------------------------------------------------------
    function speakText(text, btnEl) {
        window.speechSynthesis.cancel();
        
        if (btnEl && btnEl.classList.contains("speaking")) {
            document.querySelectorAll(".audio-btn").forEach(b => b.classList.remove("speaking"));
            return;
        }
        
        document.querySelectorAll(".audio-btn").forEach(b => b.classList.remove("speaking"));
        if (btnEl) btnEl.classList.add("speaking");
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.85; 
        
        const voices = window.speechSynthesis.getVoices();
        const hindiVoice = voices.find(v => v.lang === "hi-IN" || v.lang.startsWith("hi"));
        if (hindiVoice) {
            utterance.voice = hindiVoice;
        }
        
        utterance.onend = () => {
            if (btnEl) btnEl.classList.remove("speaking");
        };
        utterance.onerror = () => {
            if (btnEl) btnEl.classList.remove("speaking");
        };
        
        window.speechSynthesis.speak(utterance);
    }

    // -------------------------------------------------------------
    // Render Key Points on Dashboard
    // -------------------------------------------------------------
    if (typeof lessonData !== "undefined" && lessonData.keyPoints) {
        const keyPointsList = document.getElementById("key-points-list");
        if (keyPointsList) {
            keyPointsList.innerHTML = "";
            lessonData.keyPoints.forEach((point, idx) => {
                const card = document.createElement("div");
                card.className = "point-card";
                
                const speakVal = `पॉइंट ${idx + 1}. ${point.title}. ${point.desc.replace(/<[^>]*>/g, "")}`;
                
                card.innerHTML = `
                    <div class="point-card-header">
                        <h4>${idx + 1}. ${point.title}</h4>
                        <div class="point-actions">
                            <select class="confidence-select" data-point-idx="${idx}">
                                <option value="select">Study Status</option>
                                <option value="hard">🔴 Hard</option>
                                <option value="medium">🟡 Medium</option>
                                <option value="easy">🟢 Easy</option>
                            </select>
                            <button class="audio-btn" title="Listen Hinglish Explanation"><i class="fas fa-volume-up"></i></button>
                        </div>
                    </div>
                    <p>${point.desc}</p>
                `;
                
                const audioBtn = card.querySelector(".audio-btn");
                audioBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    speakText(speakVal, audioBtn);
                });
                
                const confSelect = card.querySelector(".confidence-select");
                confSelect.addEventListener("change", (e) => {
                    const status = e.target.value;
                    confSelect.className = `confidence-select ${status}`;
                });
                
                keyPointsList.appendChild(card);
            });
        }
    }

    // -------------------------------------------------------------
    // Premium Feature 2: Slide-Based Subjective Q&A (2 per slide)
    // -------------------------------------------------------------
    let subjectiveSlides = [];
    let currentSubjSlideIdx = 0;

    // Visual mappings for questions
    const questionVisuals = {
        0: {
            title: "प्रकाशिकी परावर्तन और अपवर्तन",
            type: "optics_refraction",
            eyebrow: "Reflection & Refraction Visual",
            desc: "आपतित किरण (Incident Ray) जब हवा (Medium 1) से कांच (Medium 2) के इंटरफ़ेस पर स्थित बिंदु O (आपतन बिंदु) पर पड़ती है, तो वह दो भागों में विभाजित होती है - परावर्तित किरण (Reflected Ray) और अपवर्तित किरण (Refracted Ray)। कांच सघन माध्यम (dense medium) होने के कारण अपवर्तित किरण अभिलंब (Normal) की ओर झुक जाती है।"
        },
        1: {
            title: "विद्युत चुंबकीय तरंग संचरण",
            type: "em_wave",
            eyebrow: "Electromagnetic Wave propagation",
            desc: "प्रकाश एक विद्युत चुंबकीय तरंग (Electromagnetic Wave) है। इसमें नीली तरंग विद्युत क्षेत्र (Electric Field - E) और लाल तरंग चुंबकीय क्षेत्र (Magnetic Field - B) को दर्शाती है। दोनों एक दूसरे के लंबवत कंपित होती हैं।"
        },
        2: {
            title: "अंतरिक्ष में काला आसमान (प्रकीर्णन)",
            type: "space_blackness",
            eyebrow: "Space Blackness & Scattering",
            desc: "अंतरिक्ष में निर्वात होने के कारण प्रकाश का प्रकीर्णन (scattering) नहीं होता। धूलकण घनत्व (Particle Density Slider) को बढ़ाकर देखें कि कैसे पृथ्वी का वातावरण प्रकाश को प्रकीर्णित कर आसमान को नीला बनाता है।"
        },
        3: {
            title: "किरण बनाम तरंग प्रकाशिकी (विवर्तन)",
            type: "ray_vs_wave_diffraction",
            eyebrow: "Ray vs Wave Diffraction",
            desc: "अवरोध या स्लिट का आकार (Slit Size) प्रकाश की तरंगदैर्ध्य की तुलना में बड़ा होने पर प्रकाश सीधी रेखा में चलता है (किरण)। जब स्लिट को बहुत छोटा किया जाता है, तो प्रकाश किनारों से मुड़ जाता है (तरंग विवर्तन)।"
        },
        4: {
            title: "एंगस्ट्रॉम (Å) सूक्ष्म पैमाने का ज़ूम",
            type: "angstrom_zoom",
            eyebrow: "Angstrom Scale Zoom",
            desc: "ज़ूम स्लाइडर को खिसकाकर मानव पैमाने (मीटर) से नीचे उतरें और अणु, परमाणु एवं एंगस्ट्रॉम (10⁻¹⁰ m) पैमाने पर प्रकाश की तरंगदैर्ध्य के सूक्ष्म रूप को देखें।"
        },
        5: {
            title: "कक्षा 12वीं की नई तरंग घटनाएं (व्यतिकरण व ध्रुवण)",
            type: "optics_12th_new",
            eyebrow: "12th Advanced Wave Optics",
            desc: "12वीं में परावर्तन-अपवर्तन के साथ व्यतिकरण (fringes) और ध्रुवण (polarization filters) जैसी तरंग घटनाओं का अध्ययन शामिल है। मोड्स बदलकर स्लाइडर से तरंगों का नियंत्रण देखें।"
        },
        6: {
            title: "बादलों में अपवर्तन और प्रकीर्णन",
            type: "cloud_scattering",
            eyebrow: "Cloud Scattering & Refraction",
            desc: "जब सूर्य बादलों के पीछे छिपा होता है, तब भी सूर्य की किरणें बादलों के जलकणों से टकराकर अपवर्तित और प्रकीर्णित (scattered) होती हैं। स्लाइडर से बादलों का घनत्व (Cloud Density) बदलें और देखें कि प्रकाश कैसे बिखरकर धरातल तक पहुँचता है।"
        },
        7: {
            title: "प्रकाश के परावर्तन के नियम",
            type: "reflection_laws",
            eyebrow: "Laws of Reflection Visual",
            desc: "आपतन कोण (i) हमेशा परावर्तन कोण (r) के बराबर होता है (∠i = ∠r)। स्लाइडर से आपतन कोण बदलें और देखें कि कैसे परावर्तित किरण तदनुसार बदलती है, और अभिलंब आपतन पर दोनों कोण शून्य हो जाते हैं।"
        },
        8: {
            title: "प्रकाश वर्ष (Light Year) का पैमाना",
            type: "light_year",
            eyebrow: "Light Year Scale Visual",
            desc: "प्रकाश वर्ष समय का नहीं, दूरी का मात्रक है। प्रकाश द्वारा एक वर्ष में निर्वात में तय की गई दूरी को देखें। स्लाइडर से समय (महीने) बदलें और ब्रह्मांडीय पैमाने पर प्रकाश की यात्रा तथा मीटर में दूरी की गणना देखें।"
        },
        9: {
            title: "वास्तविक बनाम आभासी प्रतिबिंब",
            type: "real_vs_virtual",
            eyebrow: "Real vs Virtual Image Visual",
            desc: "वास्तविक प्रतिबिंब (Real Image) प्रकाश किरणों के वास्तविक कटाव से पर्दे पर बनता है और उल्टा होता है। आभासी प्रतिबिंब (Virtual Image) केवल पीछे बढ़ाने पर बनता है, सीधा होता है और पर्दे पर नहीं लिया जा सकता। स्लाइडर से वस्तु की स्थिति (u) को फोकस (F) के अंदर और बाहर ले जाकर देखें।"
        },
        10: {
            title: "समतल दर्पण द्वारा प्रतिबिंब निर्माण",
            type: "plane_mirror",
            eyebrow: "Plane Mirror Ray Tracing",
            desc: "समतल दर्पण से वस्तु की दूरी (u) और प्रतिबिंब की दूरी (v) हमेशा समान (u = v) होती है। आवर्धन m = +1 होता है और प्रतिबिंब आभासी, सीधा व पार्श्व परिवर्तित होता है। स्लाइडर से वस्तु की दूरी बदलकर इसे सत्यापित करें।"
        },
        11: {
            title: "गोलीय दर्पण: अवतल बनाम उत्तल",
            type: "spherical_mirrors",
            eyebrow: "Spherical Mirrors Converge/Diverge",
            desc: "अवतल दर्पण (Concave Mirror) किरणों को अभिसारित (Converge) करता है जबकि उत्तल दर्पण (Convex Mirror) किरणों को अपसारित (Diverge) करता है। मोड स्विच करें और किरण की ऊंचाई बदलकर फोकस बिंदु पर उनका परावर्तन देखें।"
        },
        12: {
            title: "फोकस दूरी और वक्रता त्रिज्या संबंध (f = R/2)",
            type: "focal_radius_relation",
            eyebrow: "f = R/2 Geometrical Proof",
            desc: "गोलीय दर्पण की फोकस दूरी (f = PF) उसकी वक्रता त्रिज्या (R = PC) की ठीक आधी (f = R/2) होती है। यहाँ देखें कि कैसे मुख्य अक्ष के समांतर आने वाली किरण वक्रता केंद्र (C) से खींचे गए अभिलंब से परावर्तित होकर फोकस (F) से गुजरती है।"
        },
        13: {
            title: "कार्टेशियन चिह्न परिपाटी (Sign Convention)",
            type: "sign_convention",
            eyebrow: "Cartesian Sign Convention Axis",
            desc: "सभी दूरियां ध्रुव (P) से मापी जाती हैं। आपतित प्रकाश की दिशा (बाएं से दाएं) में दूरियां धनात्मक (+) और विपरीत दिशा में ऋणात्मक (-) होती हैं। दर्पण का मोड बदलें और देखें कि अवतल का फोकस (f) ऋणात्मक और उत्तल का धनात्मक क्यों होता है।"
        }
    };

    if (typeof lessonData !== "undefined" && lessonData.subjectiveQuestions) {
        // Keep track of the original absolute question index
        for (let i = 0; i < lessonData.subjectiveQuestions.length; i++) {
            lessonData.subjectiveQuestions[i].originalIdx = i;
        }

        // Custom Grouping: Big questions get 1 slide. Small questions (Q4/Q5 and Q8/Q9) get grouped together.
        subjectiveSlides = [
            [lessonData.subjectiveQuestions[0]], // Slide 1 (Q1)
            [lessonData.subjectiveQuestions[1]], // Slide 2 (Q2)
            [lessonData.subjectiveQuestions[2]], // Slide 3 (Q3)
            [lessonData.subjectiveQuestions[3], lessonData.subjectiveQuestions[4]], // Slide 4 (Q4 & Q5)
            [lessonData.subjectiveQuestions[5]], // Slide 5 (Q6)
            [lessonData.subjectiveQuestions[6]], // Slide 6 (Q7)
            [lessonData.subjectiveQuestions[7], lessonData.subjectiveQuestions[8]], // Slide 7 (Q8 & Q9)
            [lessonData.subjectiveQuestions[9]], // Slide 8 (Q10)
            [lessonData.subjectiveQuestions[10]], // Slide 9 (Q11)
            [lessonData.subjectiveQuestions[11]], // Slide 10 (Q12)
            [lessonData.subjectiveQuestions[12]], // Slide 11 (Q13)
            [lessonData.subjectiveQuestions[13]]  // Slide 12 (Q14)
        ];
    }
    
    function renderSubjectiveSlide() {
        const container = document.getElementById("subjective-slide-container");
        if (!container || subjectiveSlides.length === 0) return;

        container.innerHTML = "";
        const slideQuestions = subjectiveSlides[currentSubjSlideIdx];

        // Track rendered cards to set active focus
        const renderedCards = [];

        slideQuestions.forEach((q, cardIdx) => {
            const card = document.createElement("div");
            card.className = "subjective-card-item";
            card.style.cursor = "pointer";
            card.style.transition = "all 0.3s ease";
            card.style.border = "1px solid rgba(255, 255, 255, 0.06)";
            
            // Look up saved confidence state from localStorage
            const savedConf = localStorage.getItem(`conf_${q.originalIdx}`) || "";
            confidenceStore[q.originalIdx] = savedConf;
            
            // Build bullet concepts HTML
            let conceptsHtml = "";
            if (q.concepts && q.concepts.length > 0) {
                conceptsHtml = `
                    <div style="margin-top: 15px; padding: 12px; background: rgba(255,255,255,0.02); border-radius: 10px; border-left: 3px solid var(--accent-2);">
                        <h5 style="color: #00f2fe; margin-bottom: 8px; font-size: 13px; font-weight: 700;"><i class="fas fa-lightbulb"></i> Core Concepts (मुख्य बिंदु):</h5>
                        <ul style="margin-left: 15px; color: #cbd5e1; font-size: 12.5px; display: flex; flex-direction: column; gap: 5px; list-style-type: disc;">
                            ${q.concepts.map(c => `<li>${c}</li>`).join("")}
                        </ul>
                    </div>`;
            }

            // Build formula used HTML
            let formulaHtml = "";
            if (q.formula) {
                formulaHtml = `
                    <div class="formula-used-badge" style="margin-top: 12px; padding: 10px; background: rgba(245, 158, 11, 0.03); border: 1px dashed rgba(245,158,11,0.2); border-radius: 10px; color: #f59e0b; font-size: 12.5px; font-weight: bold;">
                        <i class="fas fa-calculator"></i> Formula Used: ${q.formula}
                    </div>`;
            }

            card.innerHTML = `
                <div style="display: flex; gap: 15px; align-items: flex-start;">
                    <!-- Left: vertical dots confidence ratings -->
                    <div class="confidence-dot-group">
                        <button class="conf-dot easy ${savedConf === 'easy' ? 'active' : ''}" data-status="easy" title="Easy (याद है)">🟢</button>
                        <button class="conf-dot medium ${savedConf === 'medium' ? 'active' : ''}" data-status="medium" title="Medium (भूल रहा हूँ)">🟡</button>
                        <button class="conf-dot hard ${savedConf === 'hard' ? 'active' : ''}" data-status="hard" title="Hard (याद नहीं है)">🔴</button>
                    </div>
                    
                    <!-- Middle: Content and Answer toggle -->
                    <div style="flex: 1;">
                        <h4 class="slide-question-text" style="color: #fff; font-size: 14.5px; font-weight: 700; line-height: 1.5; margin-bottom: 12px;">Q${q.originalIdx + 1}: ${q.question}</h4>
                        
                        <button class="reveal-ans-btn" style="padding: 6px 12px; font-size: 13px;"><i class="fas fa-eye"></i> Reveal Answer</button>
                        
                        <div class="slide-answer-content" style="display: none; margin-top: 12px; color: #cbd5e1; line-height: 1.6; font-size: 13.5px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 10px;">
                            <p><b>उत्तर:</b> ${q.answer}</p>
                            ${conceptsHtml}
                            ${formulaHtml}
                        </div>
                    </div>
                </div>
            `;

            // Style slide border based on status if no other focus
            if (savedConf === "easy") card.style.borderColor = "var(--success)";
            else if (savedConf === "medium") card.style.borderColor = "var(--warning)";
            else if (savedConf === "hard") card.style.borderColor = "var(--danger)";

            // Bind Reveal Answer toggle
            const revealBtn = card.querySelector(".reveal-ans-btn");
            const ansContent = card.querySelector(".slide-answer-content");
            revealBtn.addEventListener("click", (e) => {
                e.stopPropagation(); // prevent card focusing trigger
                if (ansContent.style.display === "none") {
                    ansContent.style.display = "block";
                    revealBtn.innerHTML = `<i class="fas fa-eye-slash"></i> Hide Answer`;
                } else {
                    ansContent.style.display = "none";
                    revealBtn.innerHTML = `<i class="fas fa-eye"></i> Reveal Answer`;
                }
            });

            // Bind Confidence rating dots click
            const dots = card.querySelectorAll(".conf-dot");
            dots.forEach(dot => {
                dot.addEventListener("click", (e) => {
                    e.stopPropagation(); // prevent card focus trigger
                    const status = dot.getAttribute("data-status");
                    dots.forEach(d => d.classList.remove("active"));
                    dot.classList.add("active");
                    
                    confidenceStore[q.originalIdx] = status;
                    localStorage.setItem(`conf_${q.originalIdx}`, status);
                    
                    if (card.classList.contains("active-focus")) {
                        // Keep focus highlight dominant
                    } else {
                        if (status === "easy") card.style.borderColor = "var(--success)";
                        else if (status === "medium") card.style.borderColor = "var(--warning)";
                        else if (status === "hard") card.style.borderColor = "var(--danger)";
                    }
                    
                    updateDashboardMetrics();
                });
            });

            // ── Dynamic Canvas Focus on Click ──
            card.addEventListener("click", () => {
                renderedCards.forEach(c => {
                    c.classList.remove("active-focus");
                    c.style.boxShadow = "none";
                    const saved = localStorage.getItem(`conf_${c.qData.originalIdx}`) || "";
                    if (saved === "easy") c.style.borderColor = "var(--success)";
                    else if (saved === "medium") c.style.borderColor = "var(--warning)";
                    else if (saved === "hard") c.style.borderColor = "var(--danger)";
                    else c.style.borderColor = "rgba(255, 255, 255, 0.06)";
                });
                
                card.classList.add("active-focus");
                card.style.borderColor = "#00f2fe";
                card.style.boxShadow = "0 0 15px rgba(0, 242, 254, 0.25)";
                
                triggerVisualDrawer(q.originalIdx);
            });

            card.qData = q;
            renderedCards.push(card);
            container.appendChild(card);
        });

        // Focus on the first question by default on slide load
        if (renderedCards.length > 0) {
            renderedCards[0].click();
        }
    }
    
    function triggerVisualDrawer(qIdx) {
        const visual = questionVisuals[qIdx];
        if (!visual) return;

        const controlsContainer = document.getElementById("lab-controls-container");
        const labTitle = document.getElementById("lab-title");
        if (labTitle) {
            labTitle.innerHTML = `<i class="fas fa-flask" style="color: #00f2fe;"></i> 🔬 ${visual.eyebrow} - ${visual.title}`;
        }

        let controlsHtml = "";
        // ── Universal slider control builder ──
        function sliderBlock(id, label, labelHi, min, max, step, val, color) {
            return `
                <div style="margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; font-size: 13px; color: #94a3b8; font-weight: 600; margin-bottom: 5px;">
                        <span style="font-family:'Noto Sans Devanagari','Outfit',sans-serif;">${labelHi} (${label}):</span>
                        <span id="${id}-display" style="color: ${color}; font-weight: bold;">${val}</span>
                    </div>
                    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" style="width: 100%; accent-color: ${color}; cursor: pointer;">
                </div>`;
        }
        function toggleBlock(id1, label1, id2, label2, activeIdx) {
            const s1 = activeIdx === 0 ? "background:rgba(0,242,254,0.15);color:#00f2fe;border-color:rgba(0,242,254,0.4);" : "";
            const s2 = activeIdx === 1 ? "background:rgba(0,242,254,0.15);color:#00f2fe;border-color:rgba(0,242,254,0.4);" : "";
            return `<div style="display:flex;gap:8px;margin-bottom:12px;">
                <button id="${id1}" data-active="${activeIdx === 0 ? 'true' : 'false'}" style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04);color:#cbd5e1;cursor:pointer;font-size:12px;font-weight:600;font-family:'Noto Sans Devanagari','Outfit',sans-serif;${s1}">${label1}</button>
                <button id="${id2}" data-active="${activeIdx === 1 ? 'true' : 'false'}" style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04);color:#cbd5e1;cursor:pointer;font-size:12px;font-weight:600;font-family:'Noto Sans Devanagari','Outfit',sans-serif;${s2}">${label2}</button>
            </div>`;
        }

        const controlWrap = (inner) => `<div class="drawer-controls" style="padding:15px;background:rgba(255,255,255,0.01);border:1px solid rgba(255,255,255,0.03);border-radius:12px;">${inner}</div>`;

        if (visual.type === "optics_refraction") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-angle-slider", "Angle i", "आपतन कोण i", 0, 85, 1, 45, "#fbbf24") +
                sliderBlock("drawer-mu-slider", "μ₂", "अपवर्तनांक μ₂", 1.0, 2.5, 0.05, 1.50, "#00f2fe")
            );
        } else if (visual.type === "em_wave") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-wave-slider", "Wavelength λ", "तरंग दैर्ध्य λ", 390, 780, 5, 550, "#a855f7") +
                sliderBlock("drawer-amp-slider", "Amplitude", "आयाम", 20, 80, 1, 50, "#00f2fe")
            );
        } else if (visual.type === "space_blackness") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-density-slider", "Particle Density", "कण घनत्व", 0, 100, 1, 0, "#38bdf8")
            );
        } else if (visual.type === "ray_vs_wave_diffraction") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-slit-slider", "Slit Width d", "स्लिट चौड़ाई d", 2, 120, 1, 80, "#00f2fe") +
                sliderBlock("drawer-wave-lambda", "Wavelength λ", "तरंग दैर्ध्य λ", 5, 40, 1, 15, "#f59e0b")
            );
        } else if (visual.type === "angstrom_zoom") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-zoom-slider", "Zoom Level", "ज़ूम स्तर", 0, 10, 0.1, 0, "#00f2fe")
            );
        } else if (visual.type === "optics_12th_new") {
            controlsHtml = controlWrap(
                toggleBlock("btn-mode-interference", "व्यतिकरण (Interference)", "btn-mode-polarization", "ध्रुवण (Polarization)", 0) +
                `<div style="margin-bottom:5px;font-size:12px;color:#64748b;font-weight:600;font-family:'Noto Sans Devanagari','Outfit',sans-serif;" id="drawer-optics-label">Slit Separation (d):</div>` +
                `<input type="range" id="drawer-optics-slider" min="20" max="100" value="50" style="width:100%;accent-color:#00f2fe;cursor:pointer;">`
            );
        } else if (visual.type === "cloud_scattering") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-cloud-density", "Cloud Density", "बादल घनत्व", 0, 100, 1, 60, "#60a5fa") +
                sliderBlock("drawer-sun-pos", "Sun Position", "सूर्य स्थिति", 0, 100, 1, 50, "#fbbf24")
            );
        } else if (visual.type === "reflection_laws") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-ref-angle", "Angle of Incidence i", "आपतन कोण i", 0, 85, 1, 45, "#fbbf24")
            );
        } else if (visual.type === "light_year") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-time-slider", "Time (months)", "समय (महीने)", 0, 12, 0.1, 0, "#00f2fe")
            );
        } else if (visual.type === "real_vs_virtual") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-obj-dist", "Object Distance u", "वस्तु दूरी u", 20, 300, 1, 150, "#fbbf24") +
                toggleBlock("btn-img-concave", "अवतल दर्पण (Concave)", "btn-img-convex", "उत्तल दर्पण (Convex)", 0)
            );
        } else if (visual.type === "plane_mirror") {
            // Plane Mirror with Runner velocity controls
            controlsHtml = controlWrap(
                sliderBlock("drawer-plane-dist", "Object Distance u", "वस्तु दूरी u (cm)", 30, 200, 1, 100, "#00f2fe") +
                sliderBlock("drawer-plane-vel", "Runner Velocity V", "धावक वेग V (cm/s)", 0, 25, 1, 10, "#fbbf24") +
                toggleBlock("btn-mirror-inversion", "Lateral Inversion: On", "Lateral Inversion: Off", "Lateral Inversion: Off", 0)
            );
        } else if (visual.type === "spherical_mirrors") {
            controlsHtml = controlWrap(
                toggleBlock("btn-mirror-concave", "अवतल (Concave)", "btn-mirror-convex", "उत्तल (Convex)", 0) +
                sliderBlock("drawer-ray-height", "Ray Height", "किरण ऊंचाई", 20, 100, 1, 60, "#00f2fe")
            );
        } else if (visual.type === "focal_radius_relation") {
            controlsHtml = controlWrap(
                sliderBlock("drawer-radius-slider", "Radius R", "वक्रता त्रिज्या R", 80, 250, 1, 160, "#00f2fe")
            );
        } else if (visual.type === "sign_convention") {
            controlsHtml = controlWrap(
                toggleBlock("btn-sign-concave", "अवतल (Concave)", "btn-sign-convex", "उत्तल (Convex)", 0) +
                sliderBlock("drawer-sign-x-slider", "Object Position", "वस्तु स्थिति", -200, -30, 1, -120, "#00f2fe")
            );
        }

        if (controlsContainer) {
            controlsContainer.innerHTML = controlsHtml;
        }

        const canvas = document.getElementById("ray-optics-canvas");
        if (canvas) {
            // Wire up toggle buttons
            function wireToggle(id1, id2) {
                const b1 = document.getElementById(id1);
                const b2 = document.getElementById(id2);
                if (b1 && b2) {
                    b1.addEventListener("click", () => { 
                        b1.dataset.active="true"; 
                        b2.dataset.active="false"; 
                        b1.style.background="rgba(0,242,254,0.15)"; 
                        b1.style.color="#00f2fe"; 
                        b1.style.borderColor="rgba(0,242,254,0.4)"; 
                        b2.style.background="rgba(255,255,255,0.04)"; 
                        b2.style.color="#cbd5e1"; 
                        b2.style.borderColor="rgba(255,255,255,0.1)"; 
                    });
                    b2.addEventListener("click", () => { 
                        b2.dataset.active="true"; 
                        b1.dataset.active="false"; 
                        b2.style.background="rgba(0,242,254,0.15)"; 
                        b2.style.color="#00f2fe"; 
                        b2.style.borderColor="rgba(0,242,254,0.4)"; 
                        b1.style.background="rgba(255,255,255,0.04)"; 
                        b1.style.color="#cbd5e1"; 
                        b1.style.borderColor="rgba(255,255,255,0.1)"; 
                    });
                }
            }
            if (visual.type === "optics_12th_new") wireToggle("btn-mode-interference", "btn-mode-polarization");
            if (visual.type === "spherical_mirrors") wireToggle("btn-mirror-concave", "btn-mirror-convex");
            if (visual.type === "sign_convention") wireToggle("btn-sign-concave", "btn-sign-convex");
            if (visual.type === "real_vs_virtual") wireToggle("btn-img-concave", "btn-img-convex");
            if (visual.type === "plane_mirror") wireToggle("btn-mirror-inversion-on", "btn-mirror-inversion-off"); // toggle inside plane mirror

            // Wire up display updating for range inputs
            const inputs = controlsContainer.querySelectorAll("input[type=range]");
            inputs.forEach(inp => {
                const d = document.getElementById(`${inp.id}-display`);
                inp.addEventListener("input", () => {
                    if (d) d.textContent = inp.value;
                });
            });

            // Start drawing loops
            drawVisualOnCanvas(canvas, visual.type);
        }
    }

    function drawVisualOnCanvas(canvas, type) {
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        let t = 0;
        if (activeAnimationId) cancelAnimationFrame(activeAnimationId);

        // roundRect polyfill
        if (!ctx.roundRect) {
            ctx.roundRect = function(x, y, w, h, r) {
                if (typeof r === 'number') r = [r,r,r,r];
                this.beginPath();
                this.moveTo(x + r[0], y);
                this.arcTo(x + w, y, x + w, y + h, r[1]);
                this.arcTo(x + w, y + h, x, y + h, r[2]);
                this.arcTo(x, y + h, x, y, r[3]);
                this.arcTo(x, y, x + w, y, r[0]);
                this.closePath();
            };
        }

        // ════════════════════════════════════════════
        // PREMIUM DRAWING HELPERS
        // ════════════════════════════════════════════

        const HINDI_FONT = "'Noto Sans Devanagari', 'Outfit', system-ui, sans-serif";
        const ENG_FONT = "'Outfit', system-ui, sans-serif";

        function drawBg() {
            ctx.fillStyle = "#04060e";
            ctx.fillRect(0, 0, w, h);
            // subtle grid
            ctx.strokeStyle = "rgba(255,255,255,0.015)";
            ctx.lineWidth = 0.5;
            for (let gx = 0; gx < w; gx += 30) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
            for (let gy = 0; gy < h; gy += 30) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
        }

        function drawCompass(cornerX, cornerY, radius) {
            ctx.save();
            ctx.globalAlpha = 0.06;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.arc(cornerX, cornerY, radius, 0, Math.PI * 2); ctx.stroke();
            for (let a = 0; a < 360; a += 10) {
                const rad = a * Math.PI / 180;
                const inner = a % 30 === 0 ? radius - 12 : radius - 6;
                ctx.beginPath();
                ctx.moveTo(cornerX + Math.cos(rad) * inner, cornerY + Math.sin(rad) * inner);
                ctx.lineTo(cornerX + Math.cos(rad) * radius, cornerY + Math.sin(rad) * radius);
                ctx.stroke();
            }
            ctx.restore();
        }

        function drawHindiTitle(title, subtitle) {
            ctx.fillStyle = "rgba(7, 10, 22, 0.92)";
            ctx.fillRect(0, 0, w, subtitle ? 58 : 42);
            ctx.strokeStyle = "rgba(255,255,255,0.08)";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(0, subtitle ? 58 : 42); ctx.lineTo(w, subtitle ? 58 : 42); ctx.stroke();

            ctx.font = "bold 16px " + HINDI_FONT;
            ctx.fillStyle = "#e2e8f0";
            ctx.textAlign = "left";
            ctx.fillText(title, 18, 28);
            if (subtitle) {
                ctx.font = "11px " + ENG_FONT;
                ctx.fillStyle = "#64748b";
                ctx.fillText(subtitle, 18, 48);
            }
        }

        function drawTelemetry(stats) {
            const barY = 0;
            const barH = 32;
            ctx.fillStyle = "rgba(7, 10, 22, 0.92)";
            ctx.fillRect(0, barY, w, barH);
            ctx.strokeStyle = "rgba(255,255,255,0.06)";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(0, barH); ctx.lineTo(w, barH); ctx.stroke();
            ctx.font = "bold 9.5px " + ENG_FONT;
            ctx.textAlign = "left";
            let sx = 14;
            stats.forEach(s => {
                ctx.fillStyle = "#64748b";
                ctx.fillText(s.label + ":", sx, 20);
                const lw = ctx.measureText(s.label + ":").width;
                ctx.fillStyle = s.color || "#00f2fe";
                ctx.fillText(s.value, sx + lw + 4, 20);
                sx += lw + ctx.measureText(s.value).width + 20;
            });
        }

        function drawHatchedSurface(x, y, width, height, spacing) {
            spacing = spacing || 6;
            ctx.save();
            ctx.fillStyle = "rgba(100,116,139,0.15)";
            ctx.fillRect(x, y, width, height);
            ctx.strokeStyle = "rgba(148,163,184,0.25)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let d = -height; d < width + height; d += spacing) {
                ctx.moveTo(x + d, y + height);
                ctx.lineTo(x + d + height, y);
            }
            ctx.stroke();
            // top border line (mirror surface)
            ctx.strokeStyle = "rgba(255,255,255,0.5)";
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + width, y); ctx.stroke();
            ctx.restore();
        }

        function drawNormalLine(nx, y1, y2, label) {
            ctx.save();
            ctx.strokeStyle = "rgba(255,255,255,0.35)";
            ctx.lineWidth = 1.2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(nx, y1); ctx.lineTo(nx, y2); ctx.stroke();
            ctx.setLineDash([]);
            if (label) {
                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText(label, nx, y1 - 6);
            }
            ctx.restore();
        }

        function drawLabeledRay(fromX, fromY, toX, toY, color, labelHi, labelEn, side) {
            // Ray line
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(toX, toY); ctx.stroke();
            // Arrow at midpoint
            const mx = (fromX + toX) / 2, my = (fromY + toY) / 2;
            const angle = Math.atan2(toY - fromY, toX - fromX);
            const hl = 10;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(mx + hl * Math.cos(angle), my + hl * Math.sin(angle));
            ctx.lineTo(mx - hl * Math.cos(angle - 0.45), my - hl * Math.sin(angle - 0.45));
            ctx.lineTo(mx - hl * Math.cos(angle + 0.45), my - hl * Math.sin(angle + 0.45));
            ctx.closePath(); ctx.fill();
            // Glowing pulse
            ctx.save();
            ctx.shadowBlur = 10; ctx.shadowColor = color;
            const dx = toX - fromX, dy = toY - fromY;
            const len = Math.sqrt(dx*dx + dy*dy);
            if (len > 10) {
                const pCount = Math.max(1, Math.floor(len / 55));
                for (let i = 0; i < pCount; i++) {
                    const off = ((t * 25 + i * (len / pCount)) % len) / len;
                    ctx.fillStyle = "#fff";
                    ctx.beginPath(); ctx.arc(fromX + dx * off, fromY + dy * off, 2.5, 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.restore();
            // Labels
            if (labelHi) {
                const lx = side === "left" ? Math.min(fromX, toX) - 10 : Math.max(fromX, toX) + 10;
                const ly = (fromY + toY) / 2;
                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.fillStyle = color;
                ctx.textAlign = side === "left" ? "right" : "left";
                ctx.fillText(labelHi, lx, ly - 6);
                if (labelEn) {
                    ctx.font = "10px " + ENG_FONT;
                    ctx.fillStyle = "rgba(148,163,184,0.7)";
                    ctx.fillText("(" + labelEn + ")", lx, ly + 8);
                }
            }
        }

        function drawAngleArc(vx, vy, angle1Deg, angle2Deg, radius, label, color) {
            const a1 = angle1Deg * Math.PI / 180;
            const a2 = angle2Deg * Math.PI / 180;
            ctx.strokeStyle = color || "#fff";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(vx, vy, radius, a1, a2, a1 > a2);
            ctx.stroke();
            // Label at midpoint of arc
            const aMid = (a1 + a2) / 2;
            const lx = vx + Math.cos(aMid) * (radius + 14);
            const ly = vy + Math.sin(aMid) * (radius + 14);
            ctx.font = "bold 11px " + HINDI_FONT;
            ctx.fillStyle = color || "#fff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, lx, ly);
            ctx.textBaseline = "alphabetic";
        }

        function drawProtractor(vx, vy, radius, startDeg, endDeg) {
            ctx.save();
            ctx.globalAlpha = 0.12;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 0.6;
            for (let d = startDeg; d <= endDeg; d += 5) {
                const rad = d * Math.PI / 180;
                const inner = d % 15 === 0 ? radius - 15 : radius - 7;
                ctx.beginPath();
                ctx.moveTo(vx + Math.cos(rad) * inner, vy + Math.sin(rad) * inner);
                ctx.lineTo(vx + Math.cos(rad) * radius, vy + Math.sin(rad) * radius);
                ctx.stroke();
                if (d % 15 === 0) {
                    ctx.font = "7px " + ENG_FONT;
                    ctx.fillStyle = "rgba(255,255,255,0.2)";
                    ctx.textAlign = "center";
                    ctx.fillText(d + "°", vx + Math.cos(rad) * (radius + 10), vy + Math.sin(rad) * (radius + 10));
                }
            }
            ctx.restore();
        }

        function drawFormulaBox(formula, bx, by, color) {
            ctx.font = "bold 13px " + ENG_FONT;
            const tw = ctx.measureText(formula).width;
            const pad = 10;
            ctx.fillStyle = "rgba(0,0,0,0.6)";
            ctx.strokeStyle = color || "rgba(0,242,254,0.3)";
            ctx.lineWidth = 1;
            const rx = bx - tw / 2 - pad, ry = by - 14;
            const rw = tw + pad * 2, rh = 24;
            ctx.beginPath();
            ctx.roundRect(rx, ry, rw, rh, 5);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = color || "#00f2fe";
            ctx.textAlign = "center";
            ctx.fillText(formula, bx, by + 2);
        }

        function drawMediumLabel(mx, my, text, bgColor) {
            ctx.font = "bold 11px " + HINDI_FONT;
            const tw = ctx.measureText(text).width;
            ctx.fillStyle = bgColor || "rgba(0,0,0,0.5)";
            ctx.beginPath();
            ctx.roundRect(mx - tw / 2 - 8, my - 10, tw + 16, 22, 4);
            ctx.fill();
            ctx.fillStyle = "#e2e8f0";
            ctx.textAlign = "center";
            ctx.fillText(text, mx, my + 4);
        }

        // Particle system for scattering simulations
        let particles = [];
        for (let i = 0; i < 80; i++) {
            particles.push({
                x: Math.random() * w, y: 60 + Math.random() * (h - 70),
                vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
                size: Math.random() * 2 + 1
            });
        }

        // ════════════════════════════════════════════
        // MAIN DRAW LOOP
        // ════════════════════════════════════════════
        function drawLoop() {
            ctx.clearRect(0, 0, w, h);
            t += 0.04;
            // Update particles
            particles.forEach(p => {
                p.x += p.vx; p.y += p.vy;
                if (p.x < 5 || p.x > w - 5) p.vx *= -1;
                if (p.y < 60 || p.y > h - 5) p.vy *= -1;
            });

            // ──────────────────────────────────────
            // SIM 1: OPTICS & REFRACTION (Snell's Law)
            // ──────────────────────────────────────
            if (type === "optics_refraction") {
                drawBg();
                drawCompass(w - 50, 90, 40);

                const angleSlider = document.getElementById("drawer-angle-slider");
                const muSlider = document.getElementById("drawer-mu-slider");
                const angleDeg = angleSlider ? parseFloat(angleSlider.value) : 45;
                const mu2 = muSlider ? parseFloat(muSlider.value) : 1.50;
                const mu1 = 1.0;

                // Update displays
                const ad = document.getElementById("drawer-angle-slider-display");
                const md = document.getElementById("drawer-mu-slider-display");
                if (ad) ad.textContent = angleDeg + "°";
                if (md) md.textContent = mu2.toFixed(2);

                const surfaceY = cy + 30;
                const incidentRad = angleDeg * Math.PI / 180;

                // Snell's law: sin(r) = (mu1/mu2) * sin(i)
                const sinR = (mu1 / mu2) * Math.sin(incidentRad);
                const isTIR = sinR > 1;
                const refractRad = isTIR ? Math.PI / 2 : Math.asin(sinR);
                const refractDeg = Math.round(refractRad * 180 / Math.PI);

                // Glass medium (bottom half)
                ctx.fillStyle = "rgba(0, 180, 220, 0.06)";
                ctx.fillRect(0, surfaceY, w, h - surfaceY);
                drawMediumLabel(100, surfaceY - 18, "वायु (Air) μ₁=1.0", "rgba(0,0,0,0.6)");
                drawMediumLabel(100, surfaceY + 22, "काँच (Glass) μ₂=" + mu2.toFixed(2), "rgba(0,120,180,0.3)");

                // Interface line
                ctx.strokeStyle = "rgba(255,255,255,0.2)";
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(30, surfaceY); ctx.lineTo(w - 30, surfaceY); ctx.stroke();

                // Normal
                drawNormalLine(cx, 70, h - 20, "अभिलंब (Normal)");

                // Protractor
                drawProtractor(cx, surfaceY, 80, 180, 360);

                // Incident ray
                const rayLen = 140;
                const incFromX = cx - Math.sin(incidentRad) * rayLen;
                const incFromY = surfaceY - Math.cos(incidentRad) * rayLen;
                drawLabeledRay(incFromX, incFromY, cx, surfaceY, "#fbbf24", "आपतित किरण", "Incident Ray", "left");

                // Reflected ray
                const refFromX = cx + Math.sin(incidentRad) * rayLen;
                const refFromY = surfaceY - Math.cos(incidentRad) * rayLen;
                drawLabeledRay(cx, surfaceY, refFromX, refFromY, "#22d3ee", "परावर्तित किरण", "Reflected Ray", "right");

                // Refracted ray (or TIR)
                if (!isTIR) {
                    const refrToX = cx + Math.sin(refractRad) * rayLen;
                    const refrToY = surfaceY + Math.cos(refractRad) * rayLen;
                    drawLabeledRay(cx, surfaceY, refrToX, refrToY, "#4ade80", "अपवर्तित किरण", "Refracted Ray", "right");
                    // Angle arcs
                    drawAngleArc(cx, surfaceY, 270 - angleDeg, 270, 35, "∠i=" + angleDeg + "°", "#fbbf24");
                    drawAngleArc(cx, surfaceY, 270, 270 + refractDeg, 35, "∠r=" + refractDeg + "°", "#4ade80");
                } else {
                    // TIR case
                    ctx.font = "bold 13px " + HINDI_FONT;
                    ctx.fillStyle = "#ef4444";
                    ctx.textAlign = "center";
                    ctx.fillText("पूर्ण आंतरिक परावर्तन (Total Internal Reflection)!", cx, surfaceY + 60);
                }

                // Title & formula
                drawHindiTitle("स्नेल का अपवर्तन नियम", "Snell's Law: μ₁ sin(i) = μ₂ sin(r)");
                drawFormulaBox("sin(" + angleDeg + "°)/sin(" + refractDeg + "°) = " + mu2.toFixed(2), cx, h - 20, "#00f2fe");
            }

            // ──────────────────────────────────────
            // SIM 2: EM WAVE NATURE
            // ──────────────────────────────────────
            else if (type === "em_wave") {
                drawBg();
                const waveSlider = document.getElementById("drawer-wave-slider");
                const ampSlider = document.getElementById("drawer-amp-slider");
                const lambda = waveSlider ? parseFloat(waveSlider.value) : 550;
                const amp = ampSlider ? parseFloat(ampSlider.value) : 50;
                const wd = document.getElementById("drawer-wave-slider-display");
                const amd = document.getElementById("drawer-amp-slider-display");
                if (wd) wd.textContent = lambda + " nm";
                if (amd) amd.textContent = amp;

                // Color from wavelength
                function waveColor(nm) {
                    if (nm < 440) return `rgb(${Math.round(120 + (440-nm)*1.5)}, 0, ${Math.round(200 + (440-nm)*0.5)})`;
                    if (nm < 490) return `rgb(0, ${Math.round((nm-440)*5)}, 255)`;
                    if (nm < 510) return `rgb(0, 255, ${Math.round(255-(nm-490)*12)})`;
                    if (nm < 580) return `rgb(${Math.round((nm-510)*3.6)}, 255, 0)`;
                    if (nm < 645) return `rgb(255, ${Math.round(255-(nm-580)*3.9)}, 0)`;
                    return `rgb(255, 0, 0)`;
                }
                const eColor = waveColor(lambda);
                const bColor = "#3b82f6";
                const originY = cy + 20;
                const originX = 60;
                const waveLen = w - 120;
                const freq = 0.025;

                drawHindiTitle("विद्युत चुंबकीय तरंग", "Electromagnetic Wave — Light as EM radiation");

                // Propagation axis
                ctx.strokeStyle = "rgba(255,255,255,0.15)";
                ctx.lineWidth = 1;
                ctx.setLineDash([3,3]);
                ctx.beginPath(); ctx.moveTo(originX, originY); ctx.lineTo(originX + waveLen, originY); ctx.stroke();
                ctx.setLineDash([]);

                // E field (vertical)
                ctx.strokeStyle = eColor;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                for (let x = 0; x <= waveLen; x += 2) {
                    const yVal = Math.sin((x * freq * 2 * Math.PI / 40) - t * 3) * amp;
                    if (x === 0) ctx.moveTo(originX + x, originY - yVal);
                    else ctx.lineTo(originX + x, originY - yVal);
                }
                ctx.stroke();

                // B field (simulated horizontal/depth)
                ctx.strokeStyle = bColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.7;
                ctx.beginPath();
                for (let x = 0; x <= waveLen; x += 2) {
                    const yOff = Math.sin((x * freq * 2 * Math.PI / 40) - t * 3) * amp * 0.4;
                    if (x === 0) ctx.moveTo(originX + x, originY + yOff * 0.15);
                    else ctx.lineTo(originX + x + yOff, originY + 2);
                }
                ctx.stroke();
                ctx.globalAlpha = 1.0;

                // Labels
                ctx.font = "bold 12px " + HINDI_FONT;
                ctx.fillStyle = eColor;
                ctx.textAlign = "left";
                ctx.fillText("विद्युत क्षेत्र E", originX + waveLen + 8, originY - amp + 5);
                ctx.fillStyle = bColor;
                ctx.fillText("चुंबकीय क्षेत्र B", originX + waveLen + 8, originY + 20);

                // Wavelength bracket
                const bracketY = originY + amp + 30;
                ctx.strokeStyle = "#94a3b8";
                ctx.lineWidth = 1;
                const oneWavePixels = 40 / freq;
                ctx.beginPath();
                ctx.moveTo(originX, bracketY); ctx.lineTo(originX, bracketY + 8);
                ctx.moveTo(originX, bracketY + 4); ctx.lineTo(originX + Math.min(oneWavePixels, 120), bracketY + 4);
                ctx.moveTo(originX + Math.min(oneWavePixels, 120), bracketY); ctx.lineTo(originX + Math.min(oneWavePixels, 120), bracketY + 8);
                ctx.stroke();
                ctx.font = "10px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText("तरंग दैर्ध्य λ = " + lambda + " nm", originX + Math.min(oneWavePixels, 120) / 2, bracketY + 20);

                // Speed label
                drawFormulaBox("c = 3 × 10⁸ m/s (निर्वात में)", cx, h - 18, "#94a3b8");

                // Spectrum strip
                const specY = h - 55;
                const specW = w - 80;
                for (let sx = 0; sx < specW; sx++) {
                    const nm = 390 + (sx / specW) * 390;
                    ctx.fillStyle = waveColor(nm);
                    ctx.fillRect(40 + sx, specY, 2, 12);
                }
                ctx.font = "8px " + ENG_FONT;
                ctx.fillStyle = "#64748b";
                ctx.textAlign = "left";
                ctx.fillText("3900 Å", 40, specY + 24);
                ctx.textAlign = "right";
                ctx.fillText("7800 Å", 40 + specW, specY + 24);
                // Current wavelength marker
                const markerX = 40 + ((lambda - 390) / 390) * specW;
                ctx.fillStyle = "#fff";
                ctx.beginPath(); ctx.moveTo(markerX, specY - 4); ctx.lineTo(markerX - 4, specY - 10); ctx.lineTo(markerX + 4, specY - 10); ctx.closePath(); ctx.fill();
            }

            // ──────────────────────────────────────
            // SIM 3: SPACE BLACKNESS & SCATTERING
            // ──────────────────────────────────────
            else if (type === "space_blackness") {
                const densitySlider = document.getElementById("drawer-density-slider");
                const density = densitySlider ? parseFloat(densitySlider.value) : 0;
                const dd = document.getElementById("drawer-density-slider-display");
                if (dd) dd.textContent = density;

                // Background: interpolate black to blue based on density
                const blueFrac = density / 100;
                const bgR = Math.round(4 + blueFrac * 30);
                const bgG = Math.round(6 + blueFrac * 60);
                const bgB = Math.round(14 + blueFrac * 160);
                ctx.fillStyle = `rgb(${bgR},${bgG},${bgB})`;
                ctx.fillRect(0, 0, w, h);

                drawHindiTitle("अंतरिक्ष में काला आकाश क्यों?", "Why is space black? — Scattering explained");

                // Split line
                ctx.strokeStyle = "rgba(255,255,255,0.08)";
                ctx.lineWidth = 1;
                ctx.setLineDash([4,4]);
                ctx.beginPath(); ctx.moveTo(cx, 60); ctx.lineTo(cx, h - 10); ctx.stroke();
                ctx.setLineDash([]);

                // Left: Space (always black)
                ctx.fillStyle = "#04060e";
                ctx.fillRect(10, 65, cx - 20, h - 80);
                ctx.strokeStyle = "rgba(255,255,255,0.1)";
                ctx.strokeRect(10, 65, cx - 20, h - 80);
                // Stars
                ctx.fillStyle = "#fff";
                for (let s = 0; s < 30; s++) {
                    const sx = 15 + Math.abs(Math.sin(s * 7.3)) * (cx - 35);
                    const sy = 70 + Math.abs(Math.cos(s * 5.1)) * (h - 100);
                    ctx.globalAlpha = 0.3 + Math.sin(t + s) * 0.2;
                    ctx.beginPath(); ctx.arc(sx, sy, 1, 0, Math.PI * 2); ctx.fill();
                }
                ctx.globalAlpha = 1;
                // Astronaut label
                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.fillStyle = "#64748b";
                ctx.textAlign = "center";
                ctx.fillText("🧑‍🚀 निर्वात (Vacuum)", cx / 2, h - 25);
                ctx.font = "9px " + ENG_FONT;
                ctx.fillText("कोई कण नहीं → प्रकीर्णन नहीं → काला", cx / 2, h - 12);

                // Sun rays going through left (no scatter)
                ctx.strokeStyle = "rgba(255,200,50,0.3)";
                ctx.lineWidth = 1;
                for (let r = 0; r < 5; r++) {
                    const ry = 90 + r * 40;
                    ctx.beginPath(); ctx.moveTo(15, ry); ctx.lineTo(cx - 15, ry + 20); ctx.stroke();
                }

                // Right: Earth atmosphere
                const rightX = cx + 10;
                const rightW = cx - 20;
                ctx.fillStyle = `rgba(${bgR},${bgG},${bgB},1)`;
                ctx.fillRect(rightX, 65, rightW, h - 80);
                ctx.strokeStyle = "rgba(255,255,255,0.1)";
                ctx.strokeRect(rightX, 65, rightW, h - 80);

                // Particles in right panel
                const visibleCount = Math.floor(density * 0.6);
                for (let p = 0; p < visibleCount; p++) {
                    const px = rightX + 10 + (particles[p % particles.length].x % (rightW - 20));
                    const py = 75 + (particles[p % particles.length].y % (h - 100));
                    ctx.fillStyle = `rgba(100,180,255,${0.2 + blueFrac * 0.5})`;
                    ctx.beginPath(); ctx.arc(px, py, 2 + blueFrac * 2, 0, Math.PI * 2); ctx.fill();
                    // Scatter ripple
                    if (density > 30) {
                        ctx.strokeStyle = `rgba(100,180,255,${0.1 * blueFrac})`;
                        ctx.lineWidth = 0.5;
                        ctx.beginPath(); ctx.arc(px, py, 6 + Math.sin(t + p) * 3, 0, Math.PI * 2); ctx.stroke();
                    }
                }

                // Sun rays in right (scattered)
                for (let r = 0; r < 5; r++) {
                    const ry = 90 + r * 40;
                    ctx.strokeStyle = `rgba(255,200,50,${0.15 + blueFrac * 0.2})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(rightX + 5, ry); ctx.lineTo(rightX + rightW - 5, ry + 20); ctx.stroke();
                }

                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText("🌍 वायुमंडल (Atmosphere)", rightX + rightW / 2, h - 25);
                ctx.font = "9px " + ENG_FONT;
                ctx.fillText("कण ← प्रकीर्णन → नीला आकाश", rightX + rightW / 2, h - 12);
            }

            // ──────────────────────────────────────
            // SIM 4: RAY vs WAVE DIFFRACTION
            // ──────────────────────────────────────
            else if (type === "ray_vs_wave_diffraction") {
                drawBg();
                const slitSlider = document.getElementById("drawer-slit-slider");
                const lambdaSlider = document.getElementById("drawer-wave-lambda");
                const slitW = slitSlider ? parseFloat(slitSlider.value) : 80;
                const lambdaVal = lambdaSlider ? parseFloat(lambdaSlider.value) : 15;
                const sd = document.getElementById("drawer-slit-slider-display");
                const ld = document.getElementById("drawer-wave-lambda-display");
                if (sd) sd.textContent = slitW;
                if (ld) ld.textContent = lambdaVal;

                const ratio = slitW / lambdaVal;
                const isRay = ratio > 5;

                drawHindiTitle("किरण vs तरंग प्रकाशिकी", isRay ? "d >> λ → Ray Optics (किरण)" : "d ≈ λ → Wave Optics (तरंग)");

                // Wall with slit
                const wallX = cx;
                const slitHalf = slitW / 2;
                ctx.fillStyle = "rgba(100,116,139,0.4)";
                ctx.fillRect(wallX - 3, 65, 6, cy - slitHalf - 65);
                ctx.fillRect(wallX - 3, cy + slitHalf, 6, h - cy - slitHalf - 10);

                // Slit gap highlighted
                ctx.strokeStyle = "#fbbf24";
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(wallX, cy - slitHalf); ctx.lineTo(wallX, cy + slitHalf); ctx.stroke();
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillStyle = "#fbbf24";
                ctx.textAlign = "right";
                ctx.fillText("d=" + slitW, wallX - 8, cy + 4);

                // Incoming waves (left side)
                ctx.strokeStyle = "rgba(0,242,254,0.3)";
                ctx.lineWidth = 1;
                for (let wv = 0; wv < 8; wv++) {
                    const wx = wallX - 30 - wv * 25 + Math.sin(t * 2) * 5;
                    ctx.beginPath(); ctx.moveTo(wx, 70); ctx.lineTo(wx, h - 15); ctx.stroke();
                }

                // Right side: behavior depends on ratio
                if (isRay) {
                    // Ray optics: straight rays through slit
                    for (let r = -2; r <= 2; r++) {
                        const ry = cy + r * (slitHalf / 3);
                        ctx.strokeStyle = "#22d3ee";
                        ctx.lineWidth = 1.5;
                        ctx.beginPath(); ctx.moveTo(wallX + 3, ry); ctx.lineTo(w - 20, ry); ctx.stroke();
                        // Arrow
                        ctx.fillStyle = "#22d3ee";
                        ctx.beginPath(); ctx.moveTo(w - 20, ry); ctx.lineTo(w - 28, ry - 3); ctx.lineTo(w - 28, ry + 3); ctx.closePath(); ctx.fill();
                    }
                    ctx.font = "bold 12px " + HINDI_FONT;
                    ctx.fillStyle = "#22d3ee";
                    ctx.textAlign = "center";
                    ctx.fillText("सीधी रेखा में गमन (किरण प्रकाशिकी)", cx + (w - cx) / 2, h - 20);
                } else {
                    // Wave optics: diffraction spreading
                    for (let wv = 0; wv < 12; wv++) {
                        const spread = (1 - ratio / 5) * 80 + 20;
                        const waveR = 15 + wv * 18 + Math.sin(t * 2) * 3;
                        ctx.strokeStyle = `rgba(168, 85, 247, ${0.4 - wv * 0.03})`;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.arc(wallX + 3, cy, waveR, -spread * Math.PI / 180, spread * Math.PI / 180);
                        ctx.stroke();
                    }
                    ctx.font = "bold 12px " + HINDI_FONT;
                    ctx.fillStyle = "#a855f7";
                    ctx.textAlign = "center";
                    ctx.fillText("विवर्तन (Diffraction — तरंग प्रकाशिकी)", cx + (w - cx) / 2, h - 20);
                }

                drawFormulaBox("d/λ = " + ratio.toFixed(1) + (isRay ? " (d >> λ)" : " (d ≈ λ)"), cx, h - 40, isRay ? "#22d3ee" : "#a855f7");
            }

            // ──────────────────────────────────────
            // SIM 5: ANGSTROM SCALE ZOOM
            // ──────────────────────────────────────
            else if (type === "angstrom_zoom") {
                drawBg();
                const zoomSlider = document.getElementById("drawer-zoom-slider");
                const zoom = zoomSlider ? parseFloat(zoomSlider.value) : 0;
                const zd = document.getElementById("drawer-zoom-slider-display");
                if (zd) zd.textContent = "10⁻" + Math.round(zoom) + " m";

                drawHindiTitle("एंगस्ट्रॉम: सूक्ष्म संसार में ज़ूम", "1 Å = 10⁻¹⁰ m — Zoom from human to atom scale");

                const scales = [
                    { exp: 0, label: "मनुष्य (Human)", size: "~1.7 m", icon: "🧍" },
                    { exp: 1, label: "हाथ (Hand)", size: "~10 cm", icon: "✋" },
                    { exp: 2, label: "उंगली (Finger)", size: "~1 cm", icon: "👆" },
                    { exp: 3, label: "बाल (Hair)", size: "~100 μm", icon: "〰️" },
                    { exp: 4, label: "कोशिका (Cell)", size: "~10 μm", icon: "🔬" },
                    { exp: 5, label: "जीवाणु (Bacteria)", size: "~1 μm", icon: "🦠" },
                    { exp: 6, label: "वायरस (Virus)", size: "~100 nm", icon: "🧬" },
                    { exp: 7, label: "प्रोटीन (Protein)", size: "~10 nm", icon: "⚛️" },
                    { exp: 8, label: "अणु (Molecule)", size: "~1 nm", icon: "⚗️" },
                    { exp: 9, label: "बॉन्ड (Bond)", size: "~0.1 nm", icon: "🔗" },
                    { exp: 10, label: "परमाणु (Atom)", size: "1 Å = 10⁻¹⁰ m", icon: "⚛️" }
                ];

                // Zoom ladder
                const ladderX = 50;
                const ladderW = w - 100;
                const stepH = (h - 130) / scales.length;

                for (let i = 0; i < scales.length; i++) {
                    const sy = 75 + i * stepH;
                    const isActive = Math.abs(zoom - scales[i].exp) < 0.6;
                    const alpha = isActive ? 1 : 0.25;

                    // Bar
                    ctx.fillStyle = isActive ? "rgba(0,242,254,0.12)" : "rgba(255,255,255,0.02)";
                    ctx.beginPath();
                    ctx.roundRect(ladderX, sy, ladderW, stepH - 4, 6);
                    ctx.fill();
                    if (isActive) {
                        ctx.strokeStyle = "rgba(0,242,254,0.3)";
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }

                    ctx.globalAlpha = alpha;
                    // Icon
                    ctx.font = "18px sans-serif";
                    ctx.textAlign = "left";
                    ctx.fillText(scales[i].icon, ladderX + 10, sy + stepH / 2 + 6);
                    // Label
                    ctx.font = "bold 11px " + HINDI_FONT;
                    ctx.fillStyle = isActive ? "#e2e8f0" : "#64748b";
                    ctx.fillText(scales[i].label, ladderX + 40, sy + stepH / 2 - 2);
                    // Size
                    ctx.font = "10px " + ENG_FONT;
                    ctx.fillStyle = isActive ? "#00f2fe" : "#475569";
                    ctx.fillText(scales[i].size, ladderX + 40, sy + stepH / 2 + 12);
                    // Exponent
                    ctx.textAlign = "right";
                    ctx.font = "bold 12px " + ENG_FONT;
                    ctx.fillStyle = isActive ? "#fbbf24" : "#475569";
                    ctx.fillText("10⁻" + scales[i].exp + " m", ladderX + ladderW - 10, sy + stepH / 2 + 4);
                    ctx.globalAlpha = 1;
                }

                // Wavelength range highlight at exp 6-7
                if (zoom >= 5.5 && zoom <= 8) {
                    const wlY = 75 + 6 * stepH;
                    ctx.strokeStyle = "rgba(251,191,36,0.4)";
                    ctx.lineWidth = 1;
                    ctx.setLineDash([3,3]);
                    ctx.strokeRect(ladderX - 2, wlY - 2, ladderW + 4, stepH * 2 + 4);
                    ctx.setLineDash([]);
                    ctx.font = "bold 9px " + HINDI_FONT;
                    ctx.fillStyle = "#fbbf24";
                    ctx.textAlign = "right";
                    ctx.fillText("← दृश्य प्रकाश की तरंग दैर्ध्य (390-780 nm)", ladderX + ladderW - 5, wlY - 6);
                }
            }

            // ──────────────────────────────────────
            // SIM 6: CLASS 12TH WAVE OPTICS NEW
            // ──────────────────────────────────────
            else if (type === "optics_12th_new") {
                drawBg();
                const btnI = document.getElementById("btn-mode-interference");
                const slider = document.getElementById("drawer-optics-slider");
                const isInterference = btnI ? (btnI.dataset.active === "true") : true;
                const sliderVal = slider ? parseFloat(slider.value) : 50;

                if (isInterference) {
                    drawHindiTitle("व्यतिकरण (Interference)", "Young's Double Slit — Constructive & Destructive fringes");
                    const slitSep = sliderVal;
                    // Two slits
                    const slit1Y = cy - slitSep / 2;
                    const slit2Y = cy + slitSep / 2;
                    const wallX = 100;
                    ctx.fillStyle = "rgba(100,116,139,0.4)";
                    ctx.fillRect(wallX - 2, 65, 4, slit1Y - 68);
                    ctx.fillRect(wallX - 2, slit1Y + 4, 4, slit2Y - slit1Y - 8);
                    ctx.fillRect(wallX - 2, slit2Y + 4, 4, h - slit2Y - 14);

                    // Waves from both slits
                    for (let wv = 0; wv < 15; wv++) {
                        const r = 15 + wv * 18;
                        ctx.strokeStyle = `rgba(0,242,254,${0.3 - wv * 0.018})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath(); ctx.arc(wallX + 2, slit1Y, r + Math.sin(t * 2) * 3, -Math.PI / 3, Math.PI / 3); ctx.stroke();
                        ctx.strokeStyle = `rgba(168,85,247,${0.3 - wv * 0.018})`;
                        ctx.beginPath(); ctx.arc(wallX + 2, slit2Y, r + Math.sin(t * 2) * 3, -Math.PI / 3, Math.PI / 3); ctx.stroke();
                    }

                    // Screen with fringes
                    const screenX = w - 60;
                    ctx.fillStyle = "rgba(255,255,255,0.08)";
                    ctx.fillRect(screenX, 70, 8, h - 80);
                    const fringeWidth = Math.max(5, 200 / slitSep);
                    for (let fy = 70; fy < h - 10; fy += 2) {
                        const dist = Math.abs(fy - cy);
                        const intensity = Math.pow(Math.cos(dist * Math.PI / fringeWidth), 2);
                        ctx.fillStyle = `rgba(0, 242, 254, ${intensity * 0.8})`;
                        ctx.fillRect(screenX, fy, 8, 2);
                    }
                    ctx.font = "10px " + HINDI_FONT;
                    ctx.fillStyle = "#94a3b8";
                    ctx.textAlign = "center";
                    ctx.fillText("पर्दा (Screen)", screenX + 4, h - 8);
                } else {
                    drawHindiTitle("ध्रुवण (Polarization)", "Unpolarized → Polarized light through filter");
                    const polAngle = sliderVal;
                    // Unpolarized wave (left)
                    ctx.font = "bold 11px " + HINDI_FONT;
                    ctx.fillStyle = "#fbbf24";
                    ctx.textAlign = "center";
                    ctx.fillText("अध्रुवित प्रकाश", 80, 85);
                    for (let a = 0; a < 180; a += 20) {
                        const rad = a * Math.PI / 180;
                        ctx.strokeStyle = `rgba(251,191,36,${0.3 + Math.sin(t + a) * 0.1})`;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.moveTo(80 - Math.cos(rad) * 30, cy - Math.sin(rad) * 30);
                        ctx.lineTo(80 + Math.cos(rad) * 30, cy + Math.sin(rad) * 30);
                        ctx.stroke();
                    }

                    // Polarizer filter
                    const filterX = cx;
                    ctx.strokeStyle = "rgba(0,242,254,0.4)";
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(filterX, 90); ctx.lineTo(filterX, h - 20); ctx.stroke();
                    // Filter slits
                    const pRad = polAngle * Math.PI / 180;
                    for (let i = -5; i <= 5; i++) {
                        const fy = cy + i * 20;
                        ctx.strokeStyle = "rgba(0,242,254,0.2)";
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(filterX - Math.cos(pRad) * 12, fy - Math.sin(pRad) * 12);
                        ctx.lineTo(filterX + Math.cos(pRad) * 12, fy + Math.sin(pRad) * 12);
                        ctx.stroke();
                    }
                    ctx.font = "bold 10px " + HINDI_FONT;
                    ctx.fillStyle = "#00f2fe";
                    ctx.textAlign = "center";
                    ctx.fillText("ध्रुवक (Polarizer) θ=" + polAngle + "°", filterX, h - 8);

                    // Polarized wave (right)
                    const intensity = Math.pow(Math.cos(polAngle * Math.PI / 180), 2);
                    ctx.strokeStyle = `rgba(74,222,128,${intensity * 0.8 + 0.1})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    for (let x = filterX + 20; x < w - 20; x += 3) {
                        const phase = (x - filterX) * 0.06 - t * 3;
                        const yv = Math.sin(phase) * 30 * intensity;
                        if (x === filterX + 20) ctx.moveTo(x, cy + yv);
                        else ctx.lineTo(x, cy + yv);
                    }
                    ctx.stroke();
                    ctx.font = "bold 11px " + HINDI_FONT;
                    ctx.fillStyle = "#4ade80";
                    ctx.textAlign = "center";
                    ctx.fillText("ध्रुवित प्रकाश (I = I₀cos²θ)", w - 80, 85);
                    drawFormulaBox("I/I₀ = cos²(" + polAngle + "°) = " + intensity.toFixed(2), cx + 100, h - 30, "#4ade80");
                }
            }

            // ──────────────────────────────────────
            // SIM 7: CLOUD SCATTERING
            // ──────────────────────────────────────
            else if (type === "cloud_scattering") {
                const cloudSlider = document.getElementById("drawer-cloud-density");
                const sunSlider = document.getElementById("drawer-sun-pos");
                const cloudDensity = cloudSlider ? parseFloat(cloudSlider.value) : 60;
                const sunPos = sunSlider ? parseFloat(sunSlider.value) : 50;
                const cd = document.getElementById("drawer-cloud-density-display");
                const sp = document.getElementById("drawer-sun-pos-display");
                if (cd) cd.textContent = cloudDensity;
                if (sp) sp.textContent = sunPos;

                // Sky gradient
                const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
                skyGrad.addColorStop(0, "#0f172a");
                skyGrad.addColorStop(0.4, "#1e3a5f");
                skyGrad.addColorStop(1, "#334155");
                ctx.fillStyle = skyGrad;
                ctx.fillRect(0, 0, w, h);

                drawHindiTitle("बादलों के पीछे भी उजाला", "Cloud Scattering: Why light reaches even behind clouds");

                // Sun
                const sunX = 40 + (sunPos / 100) * (w - 80);
                const sunY = 90;
                ctx.save();
                ctx.shadowBlur = 30; ctx.shadowColor = "#fbbf24";
                ctx.fillStyle = "#fbbf24";
                ctx.beginPath(); ctx.arc(sunX, sunY, 18, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillStyle = "#fbbf24";
                ctx.textAlign = "center";
                ctx.fillText("सूर्य (Sun)", sunX, sunY - 28);

                // Cloud shape
                const cloudX = cx - 60, cloudY = 160, cloudW = 200, cloudH = 80;
                ctx.fillStyle = `rgba(200,210,230,${0.1 + cloudDensity * 0.004})`;
                ctx.beginPath();
                ctx.ellipse(cloudX + cloudW / 2, cloudY + cloudH / 2, cloudW / 2, cloudH / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "rgba(255,255,255,0.15)";
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText("बादल (Cloud)", cloudX + cloudW / 2, cloudY - 8);

                // Water droplets inside cloud
                const dropletCount = Math.floor(cloudDensity * 0.4);
                for (let d = 0; d < dropletCount; d++) {
                    const dx = cloudX + 20 + (Math.abs(Math.sin(d * 3.7)) * (cloudW - 40));
                    const dy = cloudY + 15 + (Math.abs(Math.cos(d * 2.3)) * (cloudH - 30));
                    ctx.fillStyle = `rgba(130,180,255,${0.3 + Math.sin(t + d) * 0.1})`;
                    ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill();
                }

                // Sun rays hitting cloud
                for (let r = 0; r < 6; r++) {
                    const rx = cloudX + 20 + r * 30;
                    ctx.strokeStyle = "rgba(251,191,36,0.25)";
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(sunX, sunY + 18); ctx.lineTo(rx, cloudY); ctx.stroke();
                }

                // Scattered rays below cloud
                const scatterIntensity = cloudDensity / 100;
                for (let s = 0; s < 8; s++) {
                    const sx = cloudX + 15 + s * 25;
                    const angle = -0.3 + Math.random() * 0.6;
                    ctx.strokeStyle = `rgba(255,220,120,${0.1 + scatterIntensity * 0.25})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(sx, cloudY + cloudH);
                    ctx.lineTo(sx + angle * 40, cloudY + cloudH + 100);
                    ctx.stroke();
                }

                // Ground
                ctx.fillStyle = "rgba(34,197,94,0.15)";
                ctx.fillRect(0, h - 40, w, 40);
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText("पृथ्वी (Earth) — प्रकीर्णित प्रकाश पहुँचता है", cx, h - 12);

                if (cloudDensity > 0) {
                    ctx.font = "10px " + HINDI_FONT;
                    ctx.fillStyle = "#60a5fa";
                    ctx.fillText("पानी की बूंदें (Water Droplets) → अपवर्तन + प्रकीर्णन", cx, cloudY + cloudH + 20);
                }
            }

            // ──────────────────────────────────────
            // SIM 8: LAWS OF REFLECTION
            // ──────────────────────────────────────
            else if (type === "reflection_laws") {
                drawBg();
                drawCompass(w - 55, 95, 42);

                const angleSlider = document.getElementById("drawer-ref-angle");
                const angleDeg = angleSlider ? parseFloat(angleSlider.value) : 45;
                const angD = document.getElementById("drawer-ref-angle-display");
                if (angD) angD.textContent = angleDeg + "°";

                const surfY = cy + 50;

                // Hatched reflecting surface
                drawHatchedSurface(40, surfY, w - 80, 35, 6);

                // Normal
                drawNormalLine(cx, 75, surfY + 30, "अभिलंब (Normal)");

                // Protractor
                drawProtractor(cx, surfY, 90, 180, 360);

                const incidentRad = angleDeg * Math.PI / 180;
                const rayLen = 150;

                if (angleDeg === 0) {
                    // Perpendicular incidence
                    drawLabeledRay(cx, 80, cx, surfY, "#fbbf24", "आपतित किरण", "Incident Ray", "left");
                    drawLabeledRay(cx, surfY, cx, 80, "#22d3ee", "परावर्तित किरण", "Reflected Ray", "right");
                    ctx.font = "bold 12px " + HINDI_FONT;
                    ctx.fillStyle = "#ef4444";
                    ctx.textAlign = "center";
                    ctx.fillText("विशेष स्थिति: लंबवत आपतन (i = r = 0°)", cx, surfY + 55);
                } else {
                    // Normal incidence
                    const incFromX = cx - Math.sin(incidentRad) * rayLen;
                    const incFromY = surfY - Math.cos(incidentRad) * rayLen;
                    drawLabeledRay(incFromX, incFromY, cx, surfY, "#fbbf24", "आपतित किरण", "Incident Ray", "left");

                    const refToX = cx + Math.sin(incidentRad) * rayLen;
                    const refToY = surfY - Math.cos(incidentRad) * rayLen;
                    drawLabeledRay(cx, surfY, refToX, refToY, "#22d3ee", "परावर्तित किरण", "Reflected Ray", "right");

                    // Angle arcs
                    drawAngleArc(cx, surfY, 270 - angleDeg, 270, 40, "∠i=" + angleDeg + "°", "#fbbf24");
                    drawAngleArc(cx, surfY, 270, 270 + angleDeg, 40, "∠r=" + angleDeg + "°", "#22d3ee");
                }

                drawHindiTitle("परावर्तन के नियम: ∠i = ∠r", "Laws of Reflection — Incident angle always equals reflected angle");
                drawFormulaBox("∠i = ∠r = " + angleDeg + "°", cx, h - 16, "#00f2fe");

                // Rules text
                ctx.font = "10px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "left";
                ctx.fillText("नियम 1: आपतित किरण, परावर्तित किरण व अभिलंब एक ही तल में", 18, h - 45);
                ctx.fillText("नियम 2: ∠i सदैव ∠r के बराबर होता है", 18, h - 30);
            }

            // ──────────────────────────────────────
            // SIM 9: LIGHT YEAR SCALE
            // ──────────────────────────────────────
            else if (type === "light_year") {
                drawBg();
                const timeSlider = document.getElementById("drawer-time-slider");
                const timeMonths = timeSlider ? parseFloat(timeSlider.value) : 0;
                const td2 = document.getElementById("drawer-time-slider-display");
                if (td2) td2.textContent = timeMonths.toFixed(1) + " months";

                const c = 3e8;
                const seconds = timeMonths * 30.44 * 24 * 3600;
                const distance = c * seconds;
                const distStr = distance < 1e12 ? (distance / 1e9).toFixed(1) + " × 10⁹ m" :
                                distance < 1e15 ? (distance / 1e12).toFixed(2) + " × 10¹² m" :
                                (distance / 1e15).toFixed(2) + " × 10¹⁵ m";

                drawHindiTitle("प्रकाश वर्ष: दूरी का मात्रक", "Light Year — NOT a unit of time! It's DISTANCE.");

                // Scale bar
                const barY = 100;
                const barW = w - 80;
                const frac = timeMonths / 12;
                ctx.fillStyle = "rgba(255,255,255,0.05)";
                ctx.beginPath(); ctx.roundRect(40, barY, barW, 20, 5); ctx.fill();
                const grad = ctx.createLinearGradient(40, barY, 40 + barW * frac, barY);
                grad.addColorStop(0, "#fbbf24");
                grad.addColorStop(1, "#00f2fe");
                ctx.fillStyle = grad;
                ctx.beginPath(); ctx.roundRect(40, barY, barW * frac, 20, 5); ctx.fill();

                // Animated pulse on bar
                if (frac > 0) {
                    const pulseX = 40 + barW * frac;
                    ctx.save();
                    ctx.shadowBlur = 15; ctx.shadowColor = "#00f2fe";
                    ctx.fillStyle = "#fff";
                    ctx.beginPath(); ctx.arc(pulseX, barY + 10, 5, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }

                // Milestones
                const milestones = [
                    { frac: 0, label: "Earth 🌍", pos: 0 },
                    { frac: 8.3 / (365.25 * 24 * 60) / 12, label: "Sun ☀️ (8 min)", pos: 0.02 },
                    { frac: 1, label: "1 Light Year", pos: 1 }
                ];

                ctx.font = "9px " + ENG_FONT;
                ctx.textAlign = "center";
                milestones.forEach(m => {
                    const mx = 40 + barW * m.pos;
                    ctx.fillStyle = "#64748b";
                    ctx.beginPath(); ctx.moveTo(mx, barY + 20); ctx.lineTo(mx, barY + 30); ctx.stroke();
                    ctx.fillText(m.label, mx, barY + 42);
                });

                // Distance display
                ctx.font = "bold 22px " + ENG_FONT;
                ctx.fillStyle = "#00f2fe";
                ctx.textAlign = "center";
                ctx.fillText(distStr, cx, cy + 20);
                ctx.font = "bold 14px " + HINDI_FONT;
                ctx.fillStyle = "#e2e8f0";
                ctx.fillText("d = c × t", cx, cy + 50);
                ctx.font = "11px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.fillText("d = (3 × 10⁸ m/s) × (" + seconds.toExponential(2) + " s)", cx, cy + 70);

                // Full year value
                drawFormulaBox("1 प्रकाश वर्ष = 9.46 × 10¹⁵ मीटर", cx, h - 30, "#fbbf24");

                // Important note
                ctx.font = "bold 12px " + HINDI_FONT;
                ctx.fillStyle = "#ef4444";
                ctx.textAlign = "center";
                ctx.fillText("⚠ प्रकाश वर्ष दूरी का मात्रक है, समय का नहीं!", cx, h - 10);
            }

            // ──────────────────────────────────────
            // SIM 10: REAL vs VIRTUAL IMAGE
            // ──────────────────────────────────────
            else if (type === "real_vs_virtual") {
                drawBg();
                const objSlider = document.getElementById("drawer-obj-dist");
                const u = objSlider ? parseFloat(objSlider.value) : 150;
                const od = document.getElementById("drawer-obj-dist-display");
                if (od) od.textContent = u + " px";

                const btnConcave = document.getElementById("btn-img-concave");
                const isConcave = btnConcave ? (btnConcave.dataset.active === "true") : true;

                drawHindiTitle("वास्तविक vs आभासी प्रतिबिंब", isConcave ? "Concave Mirror — Real & Virtual Images" : "Convex Mirror — Always Virtual");

                const mirrorX = w - 80;
                const f = 80;
                const poleY = cy;

                // Mirror (curved line)
                ctx.strokeStyle = "#60a5fa";
                ctx.lineWidth = 3;
                ctx.beginPath();
                if (isConcave) {
                    ctx.arc(mirrorX + f, poleY, f * 1.3, Math.PI - 0.6, Math.PI + 0.6);
                } else {
                    ctx.arc(mirrorX - f, poleY, f * 1.3, -0.6, 0.6);
                }
                ctx.stroke();

                // Principal axis
                ctx.strokeStyle = "rgba(255,255,255,0.15)";
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(20, poleY); ctx.lineTo(w - 20, poleY); ctx.stroke();

                // Labels P, F, C
                ctx.font = "bold 11px " + ENG_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "center";
                ctx.fillText("P", mirrorX, poleY + 20);
                if (isConcave) {
                    ctx.fillText("F", mirrorX - f, poleY + 20);
                    ctx.fillText("C", mirrorX - 2 * f, poleY + 20);
                    // Dot markers
                    ctx.fillStyle = "#fbbf24";
                    ctx.beginPath(); ctx.arc(mirrorX - f, poleY, 3, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(mirrorX - 2 * f, poleY, 3, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillText("F", mirrorX + f, poleY + 20);
                    ctx.fillStyle = "#fbbf24";
                    ctx.beginPath(); ctx.arc(mirrorX + f, poleY, 3, 0, Math.PI * 2); ctx.fill();
                }

                // Object (arrow)
                const objX = mirrorX - u;
                const objH = 60;
                ctx.strokeStyle = "#fbbf24";
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(objX, poleY); ctx.lineTo(objX, poleY - objH); ctx.stroke();
                ctx.fillStyle = "#fbbf24";
                ctx.beginPath(); ctx.moveTo(objX, poleY - objH); ctx.lineTo(objX - 5, poleY - objH + 10); ctx.lineTo(objX + 5, poleY - objH + 10); ctx.closePath(); ctx.fill();
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillText("वस्तु (Object)", objX, poleY + 16);

                // Image calculation (mirror formula)
                if (isConcave) {
                    const fVal = -f;
                    const uVal = -u;
                    const v = 1 / (1 / fVal - 1 / uVal);
                    const m = -v / uVal;
                    const imgX = mirrorX + v;
                    const imgH = objH * Math.abs(m);

                    if (u > f) {
                        // Real image (inverted)
                        ctx.strokeStyle = "#4ade80";
                        ctx.lineWidth = 2.5;
                        ctx.beginPath(); ctx.moveTo(imgX, poleY); ctx.lineTo(imgX, poleY + Math.min(imgH, 120)); ctx.stroke();
                        ctx.fillStyle = "#4ade80";
                        ctx.beginPath(); ctx.moveTo(imgX, poleY + Math.min(imgH, 120)); ctx.lineTo(imgX - 5, poleY + Math.min(imgH, 120) - 10); ctx.lineTo(imgX + 5, poleY + Math.min(imgH, 120) - 10); ctx.closePath(); ctx.fill();
                        ctx.font = "bold 10px " + HINDI_FONT;
                        ctx.textAlign = "center";
                        ctx.fillText("वास्तविक (Real) ↓", imgX, poleY + Math.min(imgH, 120) + 16);
                    } else {
                        // Virtual image (erect, behind mirror)
                        const vImg = Math.abs(v);
                        const vX = mirrorX + vImg;
                        ctx.setLineDash([4, 4]);
                        ctx.strokeStyle = "#f472b6";
                        ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.moveTo(Math.min(vX, w - 20), poleY); ctx.lineTo(Math.min(vX, w - 20), poleY - Math.min(imgH, 120)); ctx.stroke();
                        ctx.setLineDash([]);
                        ctx.font = "bold 10px " + HINDI_FONT;
                        ctx.fillStyle = "#f472b6";
                        ctx.textAlign = "center";
                        ctx.fillText("आभासी (Virtual) ↑", Math.min(vX, w - 20), poleY - Math.min(imgH, 120) - 8);
                    }
                } else {
                    // Convex: always virtual, erect, diminished
                    const fVal = f;
                    const uVal = -u;
                    const v = 1 / (1 / fVal - 1 / uVal);
                    const m = -v / uVal;
                    const imgH = objH * Math.abs(m);
                    const imgX = mirrorX + Math.abs(v);
                    ctx.setLineDash([4, 4]);
                    ctx.strokeStyle = "#f472b6";
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(Math.min(imgX, w - 20), poleY); ctx.lineTo(Math.min(imgX, w - 20), poleY - Math.min(imgH, 50)); ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.font = "bold 10px " + HINDI_FONT;
                    ctx.fillStyle = "#f472b6";
                    ctx.textAlign = "center";
                    ctx.fillText("आभासी (Virtual) ↑", Math.min(imgX, w - 20), poleY - Math.min(imgH, 50) - 8);
                }

                // Comparison table
                ctx.font = "10px " + HINDI_FONT;
                ctx.fillStyle = "#64748b";
                ctx.textAlign = "left";
                ctx.fillText("वास्तविक: उल्टा, पर्दे पर प्राप्त ✅", 15, h - 30);
                ctx.fillText("आभासी: सीधा, पर्दे पर अप्राप्त ❌", 15, h - 14);
            }

            // ──────────────────────────────────────
            // SIM 11: PLANE MIRROR
            // ──────────────────────────────────────
            else if (type === "plane_mirror") {
        drawBg();
        const distSlider = document.getElementById("drawer-plane-dist");
        const velSlider = document.getElementById("drawer-plane-vel");
        const inversionBtn = document.getElementById("btn-mirror-inversion");
        
        const objDist = distSlider ? parseFloat(distSlider.value) : 100;
        const speedV = velSlider ? parseFloat(velSlider.value) : 0;
        const isInversionOff = inversionBtn ? (inversionBtn.dataset.active === "true") : false; // dataset active is checked

        const dd2 = document.getElementById("drawer-plane-dist-display");
        if (dd2) dd2.textContent = objDist + " cm";
        const vvd = document.getElementById("drawer-plane-vel-display");
        if (vvd) vvd.textContent = speedV + " cm/s";

        drawHindiTitle("समतल दर्पण: u = v, सापेक्ष वेग = 2V", "Plane Mirror - Image distance, lateral inversion, and relative velocity");

        const mirrorX2 = cx;
        // Mirror line
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mirrorX2, 70); ctx.lineTo(mirrorX2, h - 50); ctx.stroke();
        // Hatching behind mirror (virtual side)
        drawHatchedSurface(mirrorX2 + 1, 70, 15, h - 120, 5);

        // ── Animation Calculations ──
        if (typeof window.planeMirrorOffset === "undefined") {
            window.planeMirrorOffset = 0;
            window.planeMirrorDirection = -1; // -1 for towards, 1 for away
        }

        let animOffset = 0;
        if (speedV > 0) {
            window.planeMirrorOffset += window.planeMirrorDirection * (speedV * 0.08);
            const currentD = objDist + window.planeMirrorOffset;
            if (currentD <= 35) {
                window.planeMirrorOffset = 35 - objDist;
                window.planeMirrorDirection = 1;
            } else if (currentD >= 200) {
                window.planeMirrorOffset = 200 - objDist;
                window.planeMirrorDirection = -1;
            }
            animOffset = window.planeMirrorOffset;
        } else {
            window.planeMirrorOffset = 0;
            window.planeMirrorDirection = -1;
        }

        const currentObjDist = Math.max(30, Math.min(220, objDist + animOffset));
        const currentImgDist = currentObjDist;

        const oX = mirrorX2 - currentObjDist;
        const iX = mirrorX2 + currentImgDist;
        const oH = 65; // Height of stick figure

        // ── Helper: Draw stick figure ──
        function drawStickFigure(x, y, ht, isImage, swingVal) {
            const headRad = 9;
            const tY1 = y - ht + headRad * 2;
            const tY2 = y - ht/2;
            
            ctx.strokeStyle = isImage ? "#f472b6" : "#fbbf24";
            ctx.lineWidth = 2.5;
            if (isImage) ctx.setLineDash([3, 3]);

            // Head
            ctx.beginPath();
            ctx.arc(x, y - ht + headRad, headRad, 0, Math.PI * 2);
            ctx.stroke();

            // Torso
            ctx.beginPath(); ctx.moveTo(x, tY1); ctx.lineTo(x, tY2); ctx.stroke();

            // Legs
            const angle = Math.sin(swingVal) * 0.4;
            ctx.beginPath();
            ctx.moveTo(x, tY2);
            ctx.lineTo(x + Math.sin(angle) * 12, y);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x, tY2);
            ctx.lineTo(x - Math.sin(angle) * 12, y);
            ctx.stroke();

            // Arms (one waves if inversion button is clicked/toggled)
            const waveAngle = -Math.PI / 3 + Math.sin(swingVal * 2) * 0.2;
            
            // Object left/right arm
            let leftArmExtended = true;
            let rightArmWaving = false;
            
            if (!isImage) {
                // Object waves right hand
                rightArmWaving = true;
            } else {
                // If lateral inversion is ON (default, not isInversionOff), image waves left hand (flips)
                // If lateral inversion is OFF (force no inversion), image waves right hand
                if (!isInversionOff) {
                    leftArmExtended = false; // Left arm waves (flipped)
                } else {
                    rightArmWaving = true; // Right arm waves (no flip)
                }
            }

            // Draw left arm
            ctx.beginPath();
            ctx.moveTo(x, tY1 + 4);
            if (!isImage && !rightArmWaving || isImage && !leftArmExtended) {
                // Waving hand
                ctx.lineTo(x - (isImage ? -1 : 1) * 10, tY1 - 5);
            } else {
                ctx.lineTo(x - (isImage ? -1 : 1) * 8, tY2);
            }
            ctx.stroke();

            // Draw right arm
            ctx.beginPath();
            ctx.moveTo(x, tY1 + 4);
            if (rightArmWaving || (isImage && leftArmExtended && isInversionOff)) {
                // Waving hand
                ctx.lineTo(x + (isImage ? -1 : 1) * 10, tY1 - 5);
            } else {
                ctx.lineTo(x + (isImage ? -1 : 1) * 8, tY2);
            }
            ctx.stroke();

            ctx.setLineDash([]);
        }

        // Draw Object (Runner)
        const tick = Date.now() * 0.01;
        const swing = speedV > 0 ? tick : 0;
        drawStickFigure(oX, cy, oH, false, swing);
        
        // Draw Image
        drawStickFigure(iX, cy, oH, true, swing);

        // Labels
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 12px " + HINDI_FONT;
        ctx.textAlign = "center";
        ctx.fillText("वस्तु (Object)", oX, cy + 18);
        
        ctx.fillStyle = "#f472b6";
        ctx.fillText("प्रतिबिंब (Image)", iX, cy + 18);

        // ── Velocity Vectors ──
        if (speedV > 0) {
            const dir = window.planeMirrorDirection;
            
            // Object velocity arrow
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 2;
            const arrowY = cy - oH - 15;
            ctx.beginPath();
            ctx.moveTo(oX, arrowY);
            ctx.lineTo(oX + dir * 30, arrowY);
            ctx.stroke();
            // arrow head
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.moveTo(oX + dir * 30, arrowY);
            ctx.lineTo(oX + dir * 30 - dir * 6, arrowY - 4);
            ctx.lineTo(oX + dir * 30 - dir * 6, arrowY + 4);
            ctx.closePath(); ctx.fill();
            
            ctx.font = "11px " + ENG_FONT;
            ctx.fillText("V_obj = " + (dir < 0 ? "-" : "") + speedV + " cm/s", oX, arrowY - 6);

            // Image velocity arrow (opposite direction relative to coordinates)
            ctx.strokeStyle = "#f472b6";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(iX, arrowY);
            ctx.lineTo(iX - dir * 30, arrowY);
            ctx.stroke();
            // arrow head
            ctx.fillStyle = "#f472b6";
            ctx.beginPath();
            ctx.moveTo(iX - dir * 30, arrowY);
            ctx.lineTo(iX - dir * 30 + dir * 6, arrowY - 4);
            ctx.lineTo(iX - dir * 30 + dir * 6, arrowY + 4);
            ctx.closePath(); ctx.fill();
            
            ctx.fillText("V_img = " + (dir < 0 ? "" : "-") + speedV + " cm/s", iX, arrowY - 6);

            // Relative Velocity double header at bottom
            const relY = cy + 50;
            ctx.strokeStyle = "#00f2fe";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(oX, relY);
            ctx.lineTo(iX, relY);
            ctx.stroke();
            // double heads
            ctx.fillStyle = "#00f2fe";
            ctx.beginPath();
            ctx.moveTo(oX, relY); ctx.lineTo(oX + 6, relY - 4); ctx.lineTo(oX + 6, relY + 4); ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(iX, relY); ctx.lineTo(iX - 6, relY - 4); ctx.lineTo(iX - 6, relY + 4); ctx.closePath(); ctx.fill();

            ctx.font = "bold 12px " + HINDI_FONT;
            ctx.fillText("सापेक्ष वेग (Relative Velocity) = 2V = " + (2 * speedV) + " cm/s", (oX + iX)/2, relY + 16);
        }

        // Distance markers
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        // u line
        ctx.beginPath(); ctx.moveTo(oX, cy + 32); ctx.lineTo(mirrorX2, cy + 32); ctx.stroke();
        ctx.font = "bold 10px " + ENG_FONT;
        ctx.fillStyle = "#fbbf24";
        ctx.fillText("u = " + Math.round(currentObjDist) + " cm", (oX + mirrorX2) / 2, cy + 42);
        
        // v line
        ctx.beginPath(); ctx.moveTo(mirrorX2, cy + 32); ctx.lineTo(iX, cy + 32); ctx.stroke();
        ctx.fillStyle = "#f472b6";
        ctx.fillText("v = " + Math.round(currentImgDist) + " cm", (mirrorX2 + iX) / 2, cy + 42);
        ctx.setLineDash([]);

        drawFormulaBox("u = v = " + Math.round(currentObjDist) + " cm | Rel Velocity = 2V", cx, h - 15, "#00f2fe");
    }
    
    else if (type === "spherical_mirrors") {
                drawBg();
                const btnConc = document.getElementById("btn-mirror-concave");
                const rhSlider = document.getElementById("drawer-ray-height");
                const isConcaveM = btnConc ? (btnConc.dataset.active === "true") : true;
                const rayH = rhSlider ? parseFloat(rhSlider.value) : 60;
                const rhd = document.getElementById("drawer-ray-height-display");
                if (rhd) rhd.textContent = rayH;

                const mX = w - 100;
                const R = 140;
                const foc = R / 2;

                drawHindiTitle(isConcaveM ? "अवतल दर्पण (Concave Mirror)" : "उत्तल दर्पण (Convex Mirror)",
                    isConcaveM ? "किरणें फोकस पर अभिसारित (Converge)" : "किरणें फोकस से अपसारित (Diverge)");

                // Principal axis
                ctx.strokeStyle = "rgba(255,255,255,0.15)";
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(w - 20, cy); ctx.stroke();

                // Mirror arc
                ctx.strokeStyle = "#60a5fa";
                ctx.lineWidth = 3;
                ctx.beginPath();
                if (isConcaveM) {
                    ctx.arc(mX + R, cy, R, Math.PI - 0.5, Math.PI + 0.5);
                } else {
                    ctx.arc(mX - R, cy, R, -0.5, 0.5);
                }
                ctx.stroke();

                // Labels P, F, C
                ctx.font = "bold 11px " + ENG_FONT;
                ctx.textAlign = "center";
                ctx.fillStyle = "#e2e8f0";
                ctx.fillText("P (ध्रुव)", mX, cy + 22);

                if (isConcaveM) {
                    ctx.fillStyle = "#fbbf24";
                    ctx.beginPath(); ctx.arc(mX - foc, cy, 3, 0, Math.PI * 2); ctx.fill();
                    ctx.fillText("F", mX - foc, cy + 22);
                    ctx.fillStyle = "#ef4444";
                    ctx.beginPath(); ctx.arc(mX - R, cy, 3, 0, Math.PI * 2); ctx.fill();
                    ctx.fillText("C", mX - R, cy + 22);

                    // Parallel rays converging to F
                    for (let r = -2; r <= 2; r++) {
                        const ry = cy + r * (rayH / 3);
                        if (Math.abs(r) > 0 || true) {
                            ctx.strokeStyle = "#22d3ee";
                            ctx.lineWidth = 1.5;
                            ctx.beginPath(); ctx.moveTo(30, ry); ctx.lineTo(mX, ry); ctx.stroke();
                            // Arrow
                            ctx.fillStyle = "#22d3ee";
                            ctx.beginPath(); ctx.moveTo(mX - 1, ry); ctx.lineTo(mX - 9, ry - 3); ctx.lineTo(mX - 9, ry + 3); ctx.closePath(); ctx.fill();
                            // Reflected to F
                            ctx.strokeStyle = "#fbbf24";
                            ctx.beginPath(); ctx.moveTo(mX, ry); ctx.lineTo(mX - foc, cy); ctx.stroke();
                        }
                    }
                } else {
                    ctx.fillStyle = "#fbbf24";
                    ctx.beginPath(); ctx.arc(mX + foc, cy, 3, 0, Math.PI * 2); ctx.fill();
                    ctx.fillText("F", mX + foc, cy + 22);

                    // Parallel rays diverging from F
                    for (let r = -2; r <= 2; r++) {
                        const ry = cy + r * (rayH / 3);
                        ctx.strokeStyle = "#22d3ee";
                        ctx.lineWidth = 1.5;
                        ctx.beginPath(); ctx.moveTo(30, ry); ctx.lineTo(mX, ry); ctx.stroke();
                        // Reflected diverging
                        const refAngle = Math.atan2(ry - cy, mX - (mX + foc));
                        ctx.strokeStyle = "#fbbf24";
                        ctx.beginPath(); ctx.moveTo(mX, ry);
                        ctx.lineTo(mX - 120 * Math.cos(refAngle * 0.5), ry - 80 * Math.sign(r || 1)); ctx.stroke();
                        // Virtual extension (dashed) to F behind
                        ctx.setLineDash([3, 3]);
                        ctx.strokeStyle = "rgba(251,191,36,0.3)";
                        ctx.beginPath(); ctx.moveTo(mX, ry); ctx.lineTo(mX + foc, cy); ctx.stroke();
                        ctx.setLineDash([]);
                    }
                }

                drawFormulaBox(isConcaveM ? "अभिसारी (Converging) → f = -ve" : "अपसारी (Diverging) → f = +ve", cx, h - 14, "#00f2fe");
            }

            // ──────────────────────────────────────
            // SIM 13: f = R/2 PROOF
            // ──────────────────────────────────────
            else if (type === "focal_radius_relation") {
                drawBg();
                const rSlider = document.getElementById("drawer-radius-slider");
                const R2 = rSlider ? parseFloat(rSlider.value) : 160;
                const rd = document.getElementById("drawer-radius-slider-display");
                if (rd) rd.textContent = "R=" + R2 + ", f=" + (R2 / 2);

                const f2 = R2 / 2;
                const mX2 = w - 90;

                drawHindiTitle("सिद्ध: f = R/2", "Proof: Focus is exactly at half of Radius of Curvature");

                // Principal axis
                ctx.strokeStyle = "rgba(255,255,255,0.15)";
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(w - 20, cy); ctx.stroke();

                // Mirror arc
                ctx.strokeStyle = "#60a5fa";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(mX2 + R2, cy, R2, Math.PI - 0.45, Math.PI + 0.45);
                ctx.stroke();

                // P, F, C markers
                const pX = mX2;
                const fX = mX2 - f2;
                const cX = mX2 - R2;

                ctx.font = "bold 12px " + ENG_FONT;
                // P
                ctx.fillStyle = "#e2e8f0";
                ctx.textAlign = "center";
                ctx.fillText("P", pX, cy + 20);
                ctx.beginPath(); ctx.arc(pX, cy, 3, 0, Math.PI * 2); ctx.fill();
                // F
                ctx.fillStyle = "#fbbf24";
                ctx.fillText("F", fX, cy + 20);
                ctx.beginPath(); ctx.arc(fX, cy, 4, 0, Math.PI * 2); ctx.fill();
                // C
                ctx.fillStyle = "#ef4444";
                ctx.fillText("C", cX, cy + 20);
                ctx.beginPath(); ctx.arc(cX, cy, 4, 0, Math.PI * 2); ctx.fill();

                // Dimension lines
                // R line (C to P)
                ctx.strokeStyle = "#ef4444";
                ctx.lineWidth = 1;
                ctx.setLineDash([3, 3]);
                ctx.beginPath(); ctx.moveTo(cX, cy + 35); ctx.lineTo(pX, cy + 35); ctx.stroke();
                ctx.setLineDash([]);
                ctx.font = "bold 10px " + ENG_FONT;
                ctx.fillStyle = "#ef4444";
                ctx.fillText("R = " + R2, (cX + pX) / 2, cy + 33);

                // f line (F to P)
                ctx.strokeStyle = "#fbbf24";
                ctx.setLineDash([3, 3]);
                ctx.beginPath(); ctx.moveTo(fX, cy + 50); ctx.lineTo(pX, cy + 50); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = "#fbbf24";
                ctx.fillText("f = " + f2, (fX + pX) / 2, cy + 48);

                // Incoming parallel ray
                const rayY = cy - 50;
                ctx.strokeStyle = "#22d3ee";
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(30, rayY); ctx.lineTo(pX, rayY); ctx.stroke();
                // Arrow
                ctx.fillStyle = "#22d3ee";
                ctx.beginPath(); ctx.moveTo(pX, rayY); ctx.lineTo(pX - 8, rayY - 4); ctx.lineTo(pX - 8, rayY + 4); ctx.closePath(); ctx.fill();

                // Normal from C to mirror point
                ctx.strokeStyle = "rgba(239,68,68,0.4)";
                ctx.lineWidth = 1;
                ctx.setLineDash([3, 3]);
                ctx.beginPath(); ctx.moveTo(cX, cy); ctx.lineTo(pX, rayY); ctx.stroke();
                ctx.setLineDash([]);

                // Reflected ray to F
                ctx.strokeStyle = "#fbbf24";
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(pX, rayY); ctx.lineTo(fX, cy); ctx.stroke();

                // Proof annotations
                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "left";
                ctx.fillText("ज्यामितीय प्रमाण:", 15, h - 60);
                ctx.font = "10px " + HINDI_FONT;
                ctx.fillText("• CF = FP (paraxial किरणों के लिए)", 15, h - 44);
                ctx.fillText("• ∴ F, C और P के ठीक मध्य में है", 15, h - 28);

                drawFormulaBox("f = R/2 = " + R2 + "/2 = " + f2, cx, h - 10, "#00f2fe");
            }

            // ──────────────────────────────────────
            // SIM 14: CARTESIAN SIGN CONVENTION
            // ──────────────────────────────────────
            else if (type === "sign_convention") {
                drawBg();
                const btnSC = document.getElementById("btn-sign-concave");
                const xSlider = document.getElementById("drawer-sign-x-slider");
                const isConcaveSC = btnSC ? (btnSC.dataset.active === "true") : true;
                const objX2 = xSlider ? parseFloat(xSlider.value) : -120;
                const xd = document.getElementById("drawer-sign-x-slider-display");
                if (xd) xd.textContent = objX2;

                drawHindiTitle("कार्टेशियन चिह्न परिपाटी", "Cartesian Sign Convention — All distances measured from Pole P");

                const originX2 = cx + 60;

                // Color zones
                // Right = +ve (green)
                ctx.fillStyle = "rgba(34,197,94,0.05)";
                ctx.fillRect(originX2, 65, w - originX2 - 10, h - 75);
                // Left = -ve (red)
                ctx.fillStyle = "rgba(239,68,68,0.05)";
                ctx.fillRect(10, 65, originX2 - 10, h - 75);

                // Axes
                ctx.strokeStyle = "rgba(255,255,255,0.3)";
                ctx.lineWidth = 1.5;
                // X axis
                ctx.beginPath(); ctx.moveTo(15, cy); ctx.lineTo(w - 15, cy); ctx.stroke();
                // Y axis
                ctx.beginPath(); ctx.moveTo(originX2, 70); ctx.lineTo(originX2, h - 15); ctx.stroke();

                // Arrow heads
                ctx.fillStyle = "#4ade80";
                ctx.beginPath(); ctx.moveTo(w - 15, cy); ctx.lineTo(w - 25, cy - 5); ctx.lineTo(w - 25, cy + 5); ctx.closePath(); ctx.fill();
                ctx.fillStyle = "#ef4444";
                ctx.beginPath(); ctx.moveTo(15, cy); ctx.lineTo(25, cy - 5); ctx.lineTo(25, cy + 5); ctx.closePath(); ctx.fill();

                // Labels
                ctx.font = "bold 11px " + HINDI_FONT;
                ctx.textAlign = "center";
                ctx.fillStyle = "#4ade80";
                ctx.fillText("+ve (धनात्मक)", w - 60, cy - 12);
                ctx.fillText("+ve ↑", originX2 + 18, 82);
                ctx.fillStyle = "#ef4444";
                ctx.fillText("-ve (ऋणात्मक)", 65, cy - 12);
                ctx.fillText("-ve ↓", originX2 + 18, h - 18);

                // P at origin
                ctx.fillStyle = "#e2e8f0";
                ctx.font = "bold 12px " + ENG_FONT;
                ctx.fillText("P (ध्रुव)", originX2, cy + 20);
                ctx.beginPath(); ctx.arc(originX2, cy, 4, 0, Math.PI * 2); ctx.fill();

                // Mirror at P
                ctx.strokeStyle = "#60a5fa";
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(originX2, cy - 60); ctx.lineTo(originX2, cy + 60); ctx.stroke();

                // Light direction arrow
                ctx.font = "10px " + HINDI_FONT;
                ctx.fillStyle = "#fbbf24";
                ctx.textAlign = "left";
                ctx.fillText("आपतित प्रकाश की दिशा →", 15, 82);

                // F and C markers
                const fSign = isConcaveSC ? -1 : 1;
                const fPos = originX2 + fSign * 70;
                const cPos = originX2 + fSign * 140;

                ctx.fillStyle = "#fbbf24";
                ctx.beginPath(); ctx.arc(fPos, cy, 4, 0, Math.PI * 2); ctx.fill();
                ctx.font = "bold 10px " + ENG_FONT;
                ctx.textAlign = "center";
                ctx.fillText("F", fPos, cy + 20);
                ctx.font = "9px " + ENG_FONT;
                ctx.fillStyle = isConcaveSC ? "#ef4444" : "#4ade80";
                ctx.fillText("f=" + (fSign * 70), fPos, cy + 32);

                ctx.fillStyle = "#ef4444";
                ctx.beginPath(); ctx.arc(cPos, cy, 4, 0, Math.PI * 2); ctx.fill();
                ctx.font = "bold 10px " + ENG_FONT;
                ctx.fillStyle = "#e2e8f0";
                ctx.fillText("C", cPos, cy + 20);

                // Object marker
                const objPx = originX2 + objX2;
                ctx.strokeStyle = "#fbbf24";
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(objPx, cy); ctx.lineTo(objPx, cy - 40); ctx.stroke();
                ctx.fillStyle = "#fbbf24";
                ctx.beginPath(); ctx.moveTo(objPx, cy - 40); ctx.lineTo(objPx - 4, cy - 32); ctx.lineTo(objPx + 4, cy - 32); ctx.closePath(); ctx.fill();
                ctx.font = "bold 10px " + HINDI_FONT;
                ctx.fillText("वस्तु", objPx, cy - 46);
                ctx.font = "9px " + ENG_FONT;
                ctx.fillStyle = "#ef4444";
                ctx.textAlign = "center";
                ctx.fillText("u=" + objX2 + " (-ve)", objPx, cy + 32);

                // Rules box
                ctx.fillStyle = "rgba(0,0,0,0.5)";
                ctx.beginPath(); ctx.roundRect(10, h - 70, 200, 58, 6); ctx.fill();
                ctx.font = "9px " + HINDI_FONT;
                ctx.fillStyle = "#94a3b8";
                ctx.textAlign = "left";
                ctx.fillText("• P से सभी दूरियां मापी जाती हैं", 18, h - 55);
                ctx.fillText("• प्रकाश दिशा में = +ve", 18, h - 42);
                ctx.fillText("• विपरीत दिशा में = -ve", 18, h - 29);
                ctx.fillText("• u सदैव -ve (वस्तु बाईं ओर)", 18, h - 16);
            }

            activeAnimationId = requestAnimationFrame(drawLoop);
        }
        drawLoop();
    }

    // -------------------------------------------------------------
    // Footer Controls Visibility & Pagination Handling
    // -------------------------------------------------------------
    function updateFooterControls() {
        if (activePanelId === "subjective-panel") {
            footerControls.style.display = "flex";
            const total = subjectiveSlides.length;
            footerMeter.textContent = `Slide ${currentSubjSlideIdx + 1} of ${total}`;
            progressFill.style.width = `${((currentSubjSlideIdx + 1) / total) * 100}%`;
            
            prevBtn.disabled = currentSubjSlideIdx === 0;
            nextBtn.disabled = currentSubjSlideIdx === total - 1;
        } 
        else if (activePanelId === "flashcard-panel") {
            footerControls.style.display = "flex";
            const total = flashcards.length;
            footerMeter.textContent = `Card ${currentCardIdx + 1} of ${total}`;
            progressFill.style.width = `${((currentCardIdx + 1) / total) * 100}%`;
            
            prevBtn.disabled = currentCardIdx === 0;
            nextBtn.disabled = currentCardIdx === total - 1;
        } 
        else {
            // Hide footer for non-paginated workspace panels
            footerControls.style.display = "none";
        }
    }

    // -------------------------------------------------------------
    // Render Detailed Lecture Notes dynamically in the Notes Panel
    // -------------------------------------------------------------
    function renderDetailedNotes() {
        const notesContainer = document.querySelector("#lecture-notes-view .notes-container");
        if (!notesContainer || typeof lessonData === "undefined") return;

        notesContainer.innerHTML = "";

        const points = lessonData.keyPoints || [];
        const sections = [
            {
                title: "1. प्रकाशिकी (Optics) और प्रकाश (Light) का परिचय",
                border: "var(--accent-2)",
                points: points.slice(0, 5)
            },
            {
                title: "2. विद्युत चुंबकीय तरंगें और प्रकीर्णन",
                border: "#fbbf24",
                points: points.slice(5, 8)
            },
            {
                title: "3. प्रकाश का परावर्तन और समतल दर्पण",
                border: "#10b981",
                points: points.slice(8, 12)
            },
            {
                title: "4. गोलीय दर्पण, फोकस और चिह्न परिपाटी",
                border: "#a855f7",
                points: points.slice(12)
            }
        ];

        sections.forEach(sec => {
            if (sec.points.length === 0) return;
            const card = document.createElement("div");
            card.className = "note-section-card";
            card.style.cssText = `background: rgba(255,255,255,0.01); border: 1px solid rgba(255,255,255,0.04); border-radius: 14px; padding: 20px; border-left: 4px solid ${sec.border}; margin-bottom: 20px;`;
            
            let pointsHtml = "";
            sec.points.forEach((p, idx) => {
                pointsHtml += `
                    <div style="margin-bottom: 15px;">
                        <h4 style="color: #00f2fe; font-size: 15px; font-weight: 700; margin-bottom: 5px;">• ${p.title}</h4>
                        <p style="color: #cbd5e1; line-height: 1.6; font-size: 14px; margin: 0; padding-left: 10px;">${p.desc}</p>
                    </div>`;
            });

            card.innerHTML = `
                <h3 style="color: #fff; margin-bottom: 15px; font-size: 18px; font-weight: 700; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">${sec.title}</h3>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    ${pointsHtml}
                </div>
            `;
            notesContainer.appendChild(card);
        });

        // Add Q&A Section at the end of Notes
        const qaCard = document.createElement("div");
        qaCard.className = "note-section-card";
        qaCard.style.cssText = "background: rgba(255,255,255,0.01); border: 1px solid rgba(255,255,255,0.04); border-radius: 14px; padding: 20px; border-left: 4px solid var(--accent); margin-bottom: 20px;";
        
        let qaHtml = "";
        const subQs = lessonData.subjectiveQuestions || [];
        subQs.forEach((q, idx) => {
            qaHtml += `
                <div style="background: rgba(0, 0, 0, 0.2); padding: 15px; border-radius: 10px; border-left: 3px solid var(--accent); margin-bottom: 12px;">
                    <p style="color: #fff; font-weight: 700; font-size: 14px; margin-bottom: 8px;">प्रश्न ${idx + 1}: ${q.question}</p>
                    <p style="color: #cbd5e1; font-size: 13.5px; line-height: 1.6; margin: 0;"><b>उत्तर:</b> ${q.answer}</p>
                </div>`;
        });

        qaCard.innerHTML = `
            <h3 style="color: #fff; margin-bottom: 15px; font-size: 18px; font-weight: 700; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">5. महत्वपूर्ण कक्षा प्रश्नोत्तर (Class Q&A)</h3>
            <div style="display: flex; flex-direction: column; gap: 5px; max-height: 600px; overflow-y: auto; padding-right: 5px;">
                ${qaHtml}
            </div>
        `;
        notesContainer.appendChild(qaCard);
    }

    // Footer buttons click handler
    prevBtn.addEventListener("click", () => {
        if (activePanelId === "subjective-panel" && currentSubjSlideIdx > 0) {
            currentSubjSlideIdx--;
            renderSubjectiveSlide();
            updateFooterControls();
        } 
        else if (activePanelId === "flashcard-panel" && currentCardIdx > 0) {
            currentCardIdx--;
            updateFlashcard();
            updateFooterControls();
        }
    });

    nextBtn.addEventListener("click", () => {
        if (activePanelId === "subjective-panel" && currentSubjSlideIdx < subjectiveSlides.length - 1) {
            currentSubjSlideIdx++;
            renderSubjectiveSlide();
            updateFooterControls();
        } 
        else if (activePanelId === "flashcard-panel" && currentCardIdx < flashcards.length - 1) {
            currentCardIdx++;
            updateFlashcard();
            updateFooterControls();
        }
    });

    // -------------------------------------------------------------
    // Premium Feature 3: Interactive Quiz Game Engine
    // -------------------------------------------------------------
    let questions = [
        {
            text: "1. लेंस की क्षमता (Power of a Lens) का SI मात्रक क्या है? (2018A, 2022A, 2024A)",
            options: [
                "A) वाट (Watt)",
                "B) जूल (Joule)",
                "C) डायोप्टर (Diopter, D)",
                "D) कैंडेला (Candela)"
            ],
            correct: 2,
            explanation: "लेंस की क्षमता का सूत्र P = 1/f (मीटर में) होता है। इसका SI मात्रक डायोप्टर (D) या m⁻¹ होता है।"
        },
        {
            text: "2. विद्युत द्विध्रुव की निरक्षीय (Equatorial) स्थिति में विद्युत विभव का मान क्या होता है? (2019A, 2024A)",
            options: [
                "A) शून्य (Zero)",
                "B) अनंत (Infinite)",
                "C) V = q / r²",
                "D) इनमें से कोई नहीं"
            ],
            correct: 0,
            explanation: "विद्युत द्विध्रुव के कारण निरक्षीय रेखा पर सभी बिंदुओं की दोनों आवेशों (+q और -q) से दूरी समान होती है, जिससे कुल विभव V = V₁ + V₂ = 0 हो जाता है।"
        },
        {
            text: "3. मुक्त आकाश की विद्युतशीलता (Permittivity of Free Space - ε₀) का मान क्या होता है? (2015A, 2022A)",
            options: [
                "A) 9 x 10⁹ F/m",
                "B) 8.85 x 10⁻¹² F/m",
                "C) 1.6 x 10⁻¹⁹ C",
                "D) 1.8 x 10¹¹ C/kg"
            ],
            correct: 1,
            explanation: "ε₀ का मान 8.85 x 10⁻¹² Farad/meter होता है, जो दो आवेशों के बीच विद्युत बल की तीव्रता निर्धारित करने में काम आता है।"
        },
        {
            text: "4. स्वप्रेरकत्व (Self-Inductance) और अन्योन्य प्रेरकत्व का SI मात्रक क्या है? (2015A, 2016A, 2024A)",
            options: [
                "A) वेबर (Weber)",
                "B) हेनरी (Henry)",
                "C) ओम (Ohm)",
                "D) फैराड (Farad)"
            ],
            correct: 1,
            explanation: "स्वप्रेरण गुणांक और अन्योन्य प्रेरण गुणांक दोनों का SI मात्रक 'हेनरी' (H) होता है। 1 H = 1 Wb/A."
        },
        {
            text: "5. तप्त तार एमीटर (Hot Wire Ammeter) प्रत्यावर्ती धारा का क्या मापता है? (2016A, 2020A, 2024A)",
            options: [
                "A) धारा का औसत मान (Average Value)",
                "B) धारा का शिखर मान (Peak Value)",
                "C) वर्ग-माध्य-मूल मान (RMS Value)",
                "D) शून्य"
            ],
            correct: 2,
            explanation: "तप्त तार एमीटर धारा के ऊष्मीय प्रभाव (H ∝ I²) पर कार्य करता है। यह धारा के वर्ग-माध्य-मूल मान (RMS Value - Irms) को मापता है।"
        }
    ];

    if (typeof lessonData !== "undefined" && lessonData.quizQuestions && lessonData.quizQuestions.length > 0) {
        questions = lessonData.quizQuestions;
    }

    let currentQuestionIdx = 0;
    let selectedOptionIdx = null;
    let score = 0;
    let questionsAnswered = 0;

    const quizContainer = document.getElementById("quiz-card");
    const questionText = quizContainer.querySelector(".question-text");
    const optionsList = quizContainer.querySelector(".options-list");
    const currentQuestionEl = document.getElementById("current-q");
    const totalQuestionsEl = document.getElementById("total-q");
    const feedbackBox = quizContainer.querySelector(".feedback-container");
    const feedbackHeader = quizContainer.querySelector(".feedback-header");
    const feedbackExplanation = quizContainer.querySelector(".feedback-explanation");
    const actionBtn = document.getElementById("quiz-action-btn");
    
    const metricsScore = document.getElementById("score-metric");
    const metricsProgress = document.getElementById("progress-metric");

    function loadQuestion(idx) {
        const q = questions[idx];
        questionText.textContent = q.text;
        optionsList.innerHTML = "";
        
        q.options.forEach((opt, oIdx) => {
            const btn = document.createElement("button");
            btn.className = "option-btn";
            
            let cleanOpt = opt;
            if (/^[A-D]\)\s*/.test(opt)) {
                cleanOpt = opt.replace(/^[A-D]\)\s*/, "");
            }
            
            btn.innerHTML = `<span class="opt-bullet">${String.fromCharCode(65 + oIdx)})</span> ${cleanOpt}`;
            btn.addEventListener("click", () => selectOption(oIdx));
            optionsList.appendChild(btn);
        });

        currentQuestionEl.textContent = idx + 1;
        totalQuestionsEl.textContent = questions.length;
        
        feedbackBox.style.display = "none";
        actionBtn.textContent = "Submit Answer";
        actionBtn.disabled = true;
        selectedOptionIdx = null;
    }

    function selectOption(oIdx) {
        if (actionBtn.textContent === "Next Question" || actionBtn.textContent === "Restart Quiz") return;
        
        selectedOptionIdx = oIdx;
        const btns = optionsList.querySelectorAll(".option-btn");
        btns.forEach((btn, idx) => {
            if (idx === oIdx) btn.classList.add("selected");
            else btn.classList.remove("selected");
        });
        actionBtn.disabled = false;
    }

    actionBtn.addEventListener("click", () => {
        const q = questions[currentQuestionIdx];

        if (actionBtn.textContent === "Submit Answer") {
            const btns = optionsList.querySelectorAll(".option-btn");
            const isCorrect = selectedOptionIdx === q.correct;
            
            btns[q.correct].classList.add("correct");
            if (!isCorrect) {
                btns[selectedOptionIdx].classList.add("incorrect");
                feedbackHeader.className = "feedback-header wrong";
                feedbackHeader.innerHTML = '<i class="fas fa-times-circle"></i> Wrong Answer!';
            } else {
                score++;
                feedbackHeader.className = "feedback-header right";
                feedbackHeader.innerHTML = '<i class="fas fa-check-circle"></i> Correct Answer!';
            }

            questionsAnswered++;
            
            metricsScore.textContent = `${score}/${questionsAnswered}`;
            const percentage = Math.round((questionsAnswered / questions.length) * 100);
            metricsProgress.textContent = `${percentage}%`;

            feedbackExplanation.textContent = q.explanation;
            feedbackBox.style.display = "block";

            if (currentQuestionIdx < questions.length - 1) {
                actionBtn.textContent = "Next Question";
            } else {
                actionBtn.textContent = "Show Quiz Report";
            }
        } 
        else if (actionBtn.textContent === "Next Question") {
            currentQuestionIdx++;
            loadQuestion(currentQuestionIdx);
        }
        else if (actionBtn.textContent === "Show Quiz Report") {
            const accuracy = Math.round((score / questions.length) * 100);
            localStorage.setItem("quiz_accuracy", accuracy);
            updateDashboardMetrics();

            let advice = "Bhai, wapas slides ko achhe se padhie aur experiments kijiye!";
            if (accuracy >= 80) advice = "Excellent! Aapke basic concepts clear hain.";
            else if (accuracy >= 50) advice = "Good! Sign Convention aur Mirror properties slides wapas check kijiye.";

            questionText.textContent = "Practice Quiz Completed!";
            optionsList.innerHTML = `
                <div style="text-align: center; padding: 20px; width: 100%;">
                    <i class="fas fa-trophy" style="font-size: 44px; color: #f59e0b; margin-bottom: 12px;"></i>
                    <div style="font-size: 36px; font-weight: 900; color: #00f2fe; margin-bottom: 10px;">
                        ${accuracy}% Accuracy
                    </div>
                    <p style="color: #cbd5e1; font-size: 14px; margin-bottom: 15px;">
                        Score: <b>${score} / ${questions.length}</b> Correct Answers
                    </p>
                    <div style="background: rgba(255,255,255,0.02); padding: 12px; border-radius: 10px; font-size: 13px; border: 1px solid rgba(255,255,255,0.05); color: #94a3b8; text-align: left; line-height: 1.5;">
                        <i class="fas fa-info-circle" style="color:#00f2fe;"></i> <b>Study Suggestion:</b> ${advice}
                    </div>
                </div>
            `;
            feedbackBox.style.display = "none";
            actionBtn.textContent = "Restart Quiz";
            actionBtn.disabled = false;
        }
        else if (actionBtn.textContent === "Restart Quiz") {
            currentQuestionIdx = 0;
            score = 0;
            questionsAnswered = 0;
            metricsScore.textContent = "0/0";
            metricsProgress.textContent = "0%";
            loadQuestion(currentQuestionIdx);
        }
    });

    // Start first question
    loadQuestion(0);

    // -------------------------------------------------------------
    // Premium Feature 4: 3D Flashcards Logic
    // -------------------------------------------------------------
    const flashcards = [
        {
            front: "प्रकाशिकी (Optics) क्या है?",
            back: "भौतिकी की वह शाखा जिसमें प्रकाश (Light) और उसकी परिघटनाओं (phenomena) जैसे परावर्तन, अपवर्तन, आदि का अध्ययन किया जाता है।"
        },
        {
            front: "लेंस मेकर का सूत्र (Lens Maker's Formula)",
            back: "<span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>1/f = (μ - 1) × (1/R₁ - 1/R₂)</b></span><br><br>जहाँ <b>f</b> = फोकस दूरी, <b>μ</b> = अपवर्तनांक, aur <b>R₁, R₂</b> = गोलीय पृष्ठों की वक्रता त्रिज्याएँ हैं।"
        },
        {
            front: "लेंस की क्षमता (Power of a Lens)",
            back: "लेंस द्वारा प्रकाश किरणों को मोड़ने की क्षमता। सूत्र: <span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>P = 1/f</b></span> (मीटर में) या <b>P = 100/f</b> (सेमी में)। मात्रक: <b>डायोप्टर (D)</b>।"
        },
        {
            front: "दृश्य प्रकाश की तरंगदैर्ध्य (Wavelength of Light)",
            back: "दृश्य प्रकाश (Visible Light) की तरंगदैर्ध्य सीमा लगभग <b>3900 Å से 7800 Å</b> (या 400 nm से 700 nm) होती है।"
        },
        {
            front: "गोलीय सतह पर अपवर्तन का सूत्र (Refraction at Spherical Surface)",
            back: "<span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>μ₂/v - μ₁/u = (μ₂ - μ₁)/R</b></span><br><br>जहाँ <b>μ₁</b> = पहले माध्यम का अपवर्तनांक, <b>μ₂</b> = दूसरे का अपवर्तनांक, <b>R</b> = वक्रता त्रिज्या।"
        }
    ];

    let currentCardIdx = 0;
    const cardEl = document.getElementById("active-flashcard");
    const frontText = document.getElementById("card-front-text");
    const backText = document.getElementById("card-back-text");
    const prevCardBtn = document.getElementById("prev-card-btn");
    const nextCardBtn = document.getElementById("next-card-btn");
    const cardNum = document.getElementById("current-card-num");
    const totalCards = document.getElementById("total-cards-num");

    function updateFlashcard() {
        if (!cardEl) return;
        cardEl.classList.remove("is-flipped");
        
        setTimeout(() => {
            const card = flashcards[currentCardIdx];
            frontText.innerHTML = card.front;
            backText.innerHTML = card.back;
            
            cardNum.textContent = currentCardIdx + 1;
            totalCards.textContent = flashcards.length;
            
            prevCardBtn.disabled = currentCardIdx === 0;
            nextCardBtn.disabled = currentCardIdx === flashcards.length - 1;
            
            // Sync with bottom footer progress if active
            if (activePanelId === "flashcard-panel") {
                updateFooterControls();
            }
        }, 150);
    }

    if (cardEl) {
        cardEl.addEventListener("click", () => {
            cardEl.classList.toggle("is-flipped");
        });

        prevCardBtn.addEventListener("click", () => {
            if (currentCardIdx > 0) {
                currentCardIdx--;
                updateFlashcard();
            }
        });

        nextCardBtn.addEventListener("click", () => {
            if (currentCardIdx < flashcards.length - 1) {
                currentCardIdx++;
                updateFlashcard();
            }
        });
        
        document.querySelectorAll(".diff-btn").forEach(btn => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const status = btn.getAttribute("data-status");
                const cardFront = cardEl.querySelector(".flashcard-front");
                if (status === "easy") {
                    cardFront.style.borderLeft = "5px solid var(--success)";
                } else if (status === "medium") {
                    cardFront.style.borderLeft = "5px solid var(--warning)";
                } else if (status === "hard") {
                    cardFront.style.borderLeft = "5px solid var(--danger)";
                }
                
                setTimeout(() => {
                    if (currentCardIdx < flashcards.length - 1) {
                        currentCardIdx++;
                        updateFlashcard();
                    }
                }, 600);
            });
        });

        updateFlashcard();
    }

    // -------------------------------------------------------------
    // Premium Feature 5: Step-by-Step Derivation Explorer
    // -------------------------------------------------------------
    const derivationSteps = [
        {
            title: "1. भूमिका एवं किरण आरेख (Introduction & Diagram)",
            content: "मान लीजिए एक पतला लेंस है जिसका अपवर्तनांक <b>μ</b> है, जो हवा (अपवर्तनांक 1) में रखा है। इसके दो गोलीय पृष्ठ हैं जिनकी वक्रता त्रिज्याएँ <b>R₁</b> और <b>R₂</b> हैं। मुख्य अक्ष पर एक बिंदु बिंब <b>O</b> रखा है। पहले पृष्ठ से अपवर्तन के बाद आभासी प्रतिबिंब <b>I₁</b> बनता है, जो दूसरे पृष्ठ के लिए बिंब का कार्य करता है, और अंतिम प्रतिबिंब <b>I</b> बनता है।"
        },
        {
            title: "2. प्रथम गोलीय पृष्ठ पर अपवर्तन (1st Surface Refraction)",
            content: "पहले पृष्ठ (त्रिज्या R₁) के लिए अपवर्तन सूत्र लगाने पर:<br><br><span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>μ/v₁ - 1/u = (μ - 1)/R₁</b></span> &nbsp; &nbsp; ---(समीकरण 1)<br><br>जहाँ <b>u</b> बिंब की दूरी है और <b>v₁</b> प्रतिबिंब I₁ की दूरी है।"
        },
        {
            title: "3. द्वितीय गोलीय पृष्ठ पर अपवर्तन (2nd Surface Refraction)",
            content: "दूसरे पृष्ठ (त्रिज्या R₂) के लिए प्रतिबिंब I₁ एक आभासी बिंब की तरह व्यवहार करता है। यहाँ प्रकाश माध्यम μ से हवा (1) में जाता है। अतः अपवर्तन सूत्र होगा:<br><br><span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>1/v - μ/v₁ = (1 - μ)/R₂</b></span> &nbsp; &nbsp; ---(समीकरण 2)<br><br>दोनों समीकरणों को जोड़ने पर हम <b>μ/v₁</b> पद को निरस्त (cancel) कर सकते हैं।"
        },
        {
            title: "4. समीकरणों का संयोजन (Combining and Final Formula)",
            content: "समीकरण 1 और समीकरण 2 को जोड़ने पर:<br><br><span style='font-family: monospace; font-size: 16px; color: #00f2fe;'><b>1/v - 1/u = (μ - 1) × (1/R₁ - 1/R₂)</b></span><br><br>चूँकि हम जानते हैं कि यदि बिंब अनंत पर हो (u = ∞) तो प्रतिबिंब फोकस पर बनता है (v = f):<br><br><span style='font-family: monospace; font-size: 16px; color: #10b981;'><b>1/f = (μ - 1) × (1/R₁ - 1/R₂)</b></span><br><br>यही लेंस मेकर सूत्र (Lens Maker's Formula) है। इति सिद्धम।"
        }
    ];

    let currentDerivStep = 0;
    const derivStepNum = document.getElementById("deriv-current-step");
    const derivTotalNum = document.getElementById("deriv-total-steps");
    const derivTitle = document.getElementById("deriv-step-title");
    const derivContent = document.getElementById("deriv-step-content");
    const derivPrevBtn = document.getElementById("deriv-prev-btn");
    const derivNextBtn = document.getElementById("deriv-next-btn");

    function updateDerivationStep() {
        if (!derivContent) return;
        const step = derivationSteps[currentDerivStep];
        derivStepNum.textContent = currentDerivStep + 1;
        derivTotalNum.textContent = derivationSteps.length;
        derivTitle.textContent = step.title;
        derivContent.innerHTML = step.content;
        
        derivPrevBtn.disabled = currentDerivStep === 0;
        derivNextBtn.disabled = currentDerivStep === derivationSteps.length - 1;
    }

    if (derivPrevBtn && derivNextBtn) {
        derivPrevBtn.addEventListener("click", () => {
            if (currentDerivStep > 0) {
                currentDerivStep--;
                updateDerivationStep();
            }
        });

        derivNextBtn.addEventListener("click", () => {
            if (currentDerivStep < derivationSteps.length - 1) {
                currentDerivStep++;
                updateDerivationStep();
            }
        });

        updateDerivationStep();
    }

    // -------------------------------------------------------------
    // Premium Feature 6: Interactive Ray Optics, Logic Gates, & LCR Simulators
    // -------------------------------------------------------------
    
    // Simulator Sub-tab Switcher
    const simTabBtns = document.querySelectorAll(".sim-tab-btn");
    const simSubPanels = document.querySelectorAll(".sim-sub-panel");

    simTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetTab = btn.getAttribute("data-sim-tab");
            
            // Toggle active tab buttons
            simTabBtns.forEach(b => {
                b.classList.remove("active");
                b.style.color = "var(--muted)";
                b.style.borderBottomColor = "transparent";
            });
            btn.classList.add("active");
            btn.style.color = "var(--accent)";
            btn.style.borderBottomColor = "var(--accent)";
            
            // Toggle sub-panels
            simSubPanels.forEach(p => {
                if (p.id === targetTab) {
                    p.classList.add("active");
                    p.style.display = "block";
                } else {
                    p.classList.remove("active");
                    p.style.display = "none";
                }
            });

            // Trigger redraw
            triggerSimRedraw(targetTab);
        });
    });

    function triggerSimRedraw(tabId) {
        if (tabId === "ray-optics-sim") {
            drawRayDiagram();
        } else if (tabId === "logic-gates-sim") {
            drawLogicGates();
        } else if (tabId === "lcr-resonance-sim") {
            updateLCRResonance();
        }
    }

    // --- SUB-TAB 1: UPGRADED RAY OPTICS SIMULATOR ---
    const simCanvas = document.getElementById("ray-optics-canvas");
    const simUSlider = document.getElementById("sim-u-slider");
    const simFSlider = document.getElementById("sim-f-slider");
    const simUVal = document.getElementById("sim-u-val");
    const simFVal = document.getElementById("sim-f-val");
    
    const calcU = document.getElementById("calc-u-val");
    const calcF = document.getElementById("calc-f-val");
    const calcV = document.getElementById("calc-v-val");
    const calcM = document.getElementById("calc-m-val");

    const deviceBtns = document.querySelectorAll(".optics-device-btn");
    let selectedDevice = "convex-lens"; // default

    deviceBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            deviceBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            selectedDevice = btn.getAttribute("data-device");
            drawRayDiagram();
        });
    });

    function drawRayDiagram() {
        if (!simCanvas || activePanelId !== "simulator-panel") return;
        const ctx = simCanvas.getContext("2d");
        const w = simCanvas.width;
        const h = simCanvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const scale = 1.0; 

        const u_val = parseFloat(simUSlider.value);
        const f_val = parseFloat(simFSlider.value);
        const u = u_val;
        const f = f_val;

        // Compute signed variables
        let isLens = selectedDevice.includes("lens");
        let isConvex = selectedDevice.includes("convex");
        let f_signed = isConvex ? f_val : -f_val;
        
        simUVal.textContent = u_val + " cm";
        simFVal.textContent = f_val + " cm";
        calcU.textContent = "-" + u_val.toFixed(1) + " cm";
        calcF.textContent = (f_signed > 0 ? "+" : "") + f_signed.toFixed(1) + " cm";

        let v_signed = 0;
        let m = 0;
        let isInfinity = false;

        if (isLens) {
            if (isConvex && Math.abs(u_val - f_val) < 2) {
                isInfinity = true;
            } else {
                v_signed = (u_val * f_signed) / (u_val - f_signed);
                m = -v_signed / u_val;
            }
        } else {
            // Mirror
            if (!isConvex && Math.abs(u_val - f_val) < 2) {
                isInfinity = true;
            } else {
                v_signed = (u_val * f_signed) / (u_val + f_signed);
                m = v_signed / u_val;
            }
        }

        const v = v_signed;

        if (isInfinity) {
            calcV.textContent = "∞ (Infinity / अनंत)";
            calcM.textContent = "∞ (Highly Magnified / अत्यधिक आवर्धित)";
        } else {
            let imageType = isLens ? (v_signed > 0 ? "Real (वास्तविक)" : "Virtual (आभासी)") 
                                   : (v_signed < 0 ? "Real (वास्तविक)" : "Virtual (आभासी)");
            let orientType = m < 0 ? "Inverted (उल्टा)" : "Erect (सीधा)";
            calcV.textContent = (v_signed > 0 ? "+" : "") + v_signed.toFixed(1) + " cm (" + imageType + ")";
            calcM.textContent = m.toFixed(2) + " (" + orientType + " & " + imageType + ")";
        }

        // Draw background
        ctx.fillStyle = "#05050d";
        ctx.fillRect(0, 0, w, h);

        // Draw grid
        ctx.strokeStyle = "rgba(255, 255, 255, 0.02)";
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 30) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += 30) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Draw Principal Axis
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.stroke();

        // Draw labels for Principal Axis
        ctx.fillStyle = "#64748b";
        ctx.font = "italic 11px Outfit, Inter";
        ctx.textAlign = "left";
        ctx.fillText("मुख्य अक्ष (Principal Axis)", 15, cy - 8);

        // Draw focal and center points depending on device
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "bold 11px Outfit, Inter";
        ctx.textAlign = "center";

        // Draw Pole / Optical Center label
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI*2);
        ctx.fill();
        ctx.fillText("P/O", cx, cy + 18);

        if (isLens) {
            const focalPts = [
                { x: cx - f_val * scale, label: "F₁" },
                { x: cx + f_val * scale, label: "F₂" },
                { x: cx - 2 * f_val * scale, label: "2F₁" },
                { x: cx + 2 * f_val * scale, label: "2F₂" }
            ];
            focalPts.forEach(pt => {
                ctx.beginPath();
                ctx.arc(pt.x, cy, 3.5, 0, Math.PI*2);
                ctx.fill();
                ctx.fillText(pt.label, pt.x, cy + 15);
            });
        } else {
            if (isConvex) {
                const pts = [
                    { x: cx + f_val * scale, label: "F" },
                    { x: cx + 2 * f_val * scale, label: "C" }
                ];
                pts.forEach(pt => {
                    ctx.beginPath();
                    ctx.arc(pt.x, cy, 3.5, 0, Math.PI*2);
                    ctx.fill();
                    ctx.fillText(pt.label, pt.x, cy + 15);
                });
            } else {
                const pts = [
                    { x: cx - f_val * scale, label: "F" },
                    { x: cx - 2 * f_val * scale, label: "C" }
                ];
                pts.forEach(pt => {
                    ctx.beginPath();
                    ctx.arc(pt.x, cy, 3.5, 0, Math.PI*2);
                    ctx.fill();
                    ctx.fillText(pt.label, pt.x, cy + 15);
                });
            }
        }

        // Draw Optical Device Shape (Lens / Mirror)
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "rgba(0, 242, 254, 0.8)";
        ctx.fillStyle = "rgba(0, 242, 254, 0.05)";

        if (selectedDevice === "convex-lens") {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 120);
            ctx.quadraticCurveTo(cx + 20, cy, cx, cy + 120);
            ctx.quadraticCurveTo(cx - 20, cy, cx, cy - 120);
            ctx.stroke();
            ctx.fill();
            ctx.fillStyle = "rgba(0, 242, 254, 0.8)";
            ctx.fillText("उत्तल लेंस (Convex Lens)", cx, cy - 130);
        } else if (selectedDevice === "concave-lens") {
            ctx.beginPath();
            ctx.moveTo(cx - 15, cy - 120);
            ctx.lineTo(cx + 15, cy - 120);
            ctx.quadraticCurveTo(cx, cy, cx + 15, cy + 120);
            ctx.lineTo(cx - 15, cy + 120);
            ctx.quadraticCurveTo(cx, cy, cx - 15, cy - 120);
            ctx.stroke();
            ctx.fill();
            ctx.fillStyle = "rgba(0, 242, 254, 0.8)";
            ctx.fillText("अवतल लेंस (Concave Lens)", cx, cy - 130);
        } else if (selectedDevice === "concave-mirror") {
            ctx.beginPath();
            ctx.arc(cx + 120, cy, 120, Math.PI - 0.7, Math.PI + 0.7);
            ctx.stroke();
            
            // Hatching mirror back
            ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
            ctx.lineWidth = 1.5;
            const startAngle = Math.PI - 0.7;
            const endAngle = Math.PI + 0.7;
            for (let angle = startAngle; angle <= endAngle; angle += 0.05) {
                const mx = cx + 120 + 120 * Math.cos(angle);
                const my = cy + 120 * Math.sin(angle);
                ctx.beginPath();
                ctx.moveTo(mx, my);
                ctx.lineTo(mx + 6, my - 4);
                ctx.stroke();
            }
            ctx.fillStyle = "rgba(0, 242, 254, 0.8)";
            ctx.fillText("अवतल दर्पण (Concave Mirror)", cx, cy - 130);
        } else if (selectedDevice === "convex-mirror") {
            ctx.beginPath();
            ctx.arc(cx - 120, cy, 120, -0.7, 0.7);
            ctx.stroke();
            
            // Hatching mirror back
            ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
            ctx.lineWidth = 1.5;
            for (let angle = -0.7; angle <= 0.7; angle += 0.05) {
                const mx = cx - 120 + 120 * Math.cos(angle);
                const my = cy + 120 * Math.sin(angle);
                ctx.beginPath();
                ctx.moveTo(mx, my);
                ctx.lineTo(mx - 6, my - 4);
                ctx.stroke();
            }
            ctx.fillStyle = "rgba(0, 242, 254, 0.8)";
            ctx.fillText("उत्तल दर्पण (Convex Mirror)", cx, cy - 130);
        }

        // Draw Object
        const objX = cx - u_val * scale;
        const objHeight = 55;
        
        ctx.shadowColor = "#3b82f6";
        ctx.shadowBlur = 8;
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(objX, cy);
        ctx.lineTo(objX, cy - objHeight);
        ctx.stroke();
        
        // Object arrow head
        ctx.fillStyle = "#3b82f6";
        ctx.beginPath();
        ctx.moveTo(objX, cy - objHeight - 4);
        ctx.lineTo(objX - 5, cy - objHeight + 4);
        ctx.lineTo(objX + 5, cy - objHeight + 4);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.fillStyle = "#fff";
        ctx.fillText("बिंब (Object)", objX, cy - objHeight - 12);
        ctx.fillText("u = -" + u_val + "cm", objX, cy + 30);

        // Draw Image & Rays
        if (!isInfinity) {
            const imgX = cx + v_signed * scale;
            const imgHeight = objHeight * m;
            
            if (imgX > 0 && imgX < w) {
                const isReal = isLens ? (v_signed > 0) : (v_signed < 0);
                const imgColor = isReal ? "#ef4444" : "#10b981";
                
                ctx.shadowColor = imgColor;
                ctx.shadowBlur = 8;
                ctx.strokeStyle = imgColor;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(imgX, cy);
                ctx.lineTo(imgX, cy + imgHeight);
                ctx.stroke();
                
                // Image arrow head
                ctx.fillStyle = imgColor;
                ctx.beginPath();
                const tipY = cy + imgHeight;
                const tipDir = imgHeight > 0 ? -5 : 5;
                ctx.moveTo(imgX, tipY);
                ctx.lineTo(imgX - 5, tipY + tipDir);
                ctx.lineTo(imgX + 5, tipY + tipDir);
                ctx.fill();
                ctx.shadowBlur = 0;
                
                ctx.fillStyle = "#fff";
                const labelY = imgHeight > 0 ? cy + imgHeight + 20 : cy + imgHeight - 12;
                ctx.fillText(isReal ? "वास्तविक प्रतिबिंब (Real Image)" : "आभासी प्रतिबिंब (Virtual Image)", imgX, labelY);
                ctx.fillText("v = " + (v_signed > 0 ? "+" : "") + v_signed.toFixed(1) + "cm", imgX, cy - (imgHeight > 0 ? 20 : -45));

                // ------------------ RAY TRACING ------------------
                ctx.lineWidth = 2;

                if (selectedDevice === "convex-lens") {
                    ctx.strokeStyle = "#eab308"; 
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy - objHeight);
                    ctx.stroke();
                    ctx.strokeStyle = "#ec4899"; 
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(imgX, cy + imgHeight);
                    ctx.stroke();

                    ctx.strokeStyle = "#00f2fe"; 
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy);
                    ctx.lineTo(imgX, cy + imgHeight);
                    ctx.stroke();

                    if (v_signed < 0) {
                        ctx.strokeStyle = "rgba(255,255,255,0.3)";
                        ctx.setLineDash([4, 4]);
                        ctx.beginPath();
                        ctx.moveTo(cx, cy - objHeight);
                        ctx.lineTo(imgX, cy + imgHeight);
                        ctx.moveTo(cx, cy);
                        ctx.lineTo(imgX, cy + imgHeight);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } 
                else if (selectedDevice === "concave-lens") {
                    ctx.strokeStyle = "#eab308";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy - objHeight);
                    ctx.stroke();
                    
                    const dx = cx - (cx - f_val * scale);
                    const dy = (cy - objHeight) - cy;
                    const len = Math.sqrt(dx*dx + dy*dy);
                    const rx = cx + (dx/len) * 200;
                    const ry = (cy - objHeight) + (dy/len) * 200;
                    ctx.strokeStyle = "#ec4899";
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(rx, ry);
                    ctx.stroke();

                    ctx.strokeStyle = "#00f2fe";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy);
                    ctx.lineTo(cx + 200, cy + (cy - (cy - objHeight)) * (200 / (cx - objX)));
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(255,255,255,0.3)";
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(cx - f_val * scale, cy);
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(objX, cy - objHeight);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
                else if (selectedDevice === "concave-mirror") {
                    ctx.strokeStyle = "#eab308";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy - objHeight);
                    ctx.stroke();
                    ctx.strokeStyle = "#ec4899";
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(imgX, cy + imgHeight);
                    ctx.stroke();

                    ctx.strokeStyle = "#00f2fe";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy);
                    ctx.lineTo(imgX, cy + imgHeight);
                    ctx.stroke();

                    if (v_signed > 0) {
                        ctx.strokeStyle = "rgba(255,255,255,0.3)";
                        ctx.setLineDash([4, 4]);
                        ctx.beginPath();
                        ctx.moveTo(cx, cy - objHeight);
                        ctx.lineTo(imgX, cy + imgHeight);
                        ctx.moveTo(cx, cy);
                        ctx.lineTo(imgX, cy + imgHeight);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                }
                else if (selectedDevice === "convex-mirror") {
                    ctx.strokeStyle = "#eab308";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy - objHeight);
                    ctx.stroke();

                    const dx = cx - (cx + f_val * scale);
                    const dy = (cy - objHeight) - cy;
                    const len = Math.sqrt(dx*dx + dy*dy);
                    const rx = cx + (dx/len) * 200;
                    const ry = (cy - objHeight) + (dy/len) * 200;
                    ctx.strokeStyle = "#ec4899";
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(rx, ry);
                    ctx.stroke();

                    ctx.strokeStyle = "#00f2fe";
                    ctx.beginPath();
                    ctx.moveTo(objX, cy - objHeight);
                    ctx.lineTo(cx, cy);
                    const ry2 = cy + objHeight;
                    const rx2 = cx - (cx - objX);
                    ctx.lineTo(rx2, ry2);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(255,255,255,0.3)";
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - objHeight);
                    ctx.lineTo(cx + f_val * scale, cy);
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(imgX, cy + imgHeight);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }
        } else {
            ctx.strokeStyle = "#eab308";
            ctx.beginPath();
            ctx.moveTo(objX, cy - objHeight);
            ctx.lineTo(cx, cy - objHeight);
            ctx.stroke();
            
            ctx.strokeStyle = "#ec4899";
            ctx.beginPath();
            ctx.moveTo(cx, cy - objHeight);
            ctx.lineTo(w, cy + 50);
            ctx.stroke();
            
            ctx.strokeStyle = "#00f2fe";
            ctx.beginPath();
            ctx.moveTo(objX, cy - objHeight);
            ctx.lineTo(cx, cy);
            ctx.lineTo(w, cy + 110);
            ctx.stroke();
            
            ctx.fillStyle = "#ef4444";
            ctx.fillText("किरणें समानांतर हैं (Rays are parallel) -> प्रतिबिंब अनंत पर (Image at Infinity)", cx, h - 25);
        }
    }

    if (simUSlider && simFSlider) {
        simUSlider.addEventListener("input", drawRayDiagram);
        simFSlider.addEventListener("input", drawRayDiagram);
        drawRayDiagram();
    }

    // --- SUB-TAB 2: LOGIC GATES SIMULATOR ---
    const logicCanvas = document.getElementById("logic-gates-canvas");
    const gateTruthTable = document.getElementById("gate-truth-table-container");
    const gateBoolean = document.getElementById("gate-boolean-expr");
    
    let gateA = 0;
    let gateB = 0;
    let selectedGate = "AND";
    let logicTime = 0;

    const gateRadios = document.querySelectorAll('input[name="gate-selector"]');
    gateRadios.forEach(radio => {
        radio.addEventListener("change", (e) => {
            selectedGate = e.target.value;
            if (selectedGate === "AND") gateBoolean.textContent = "Y = A • B";
            else if (selectedGate === "OR") gateBoolean.textContent = "Y = A + B";
            else if (selectedGate === "NOT") gateBoolean.textContent = "Y = A̅";
            renderTruthTable();
            drawLogicGates();
        });
    });

    function getGateOutput(gate, a, b) {
        if (gate === "AND") return a & b;
        if (gate === "OR") return a | b;
        if (gate === "NOT") return a === 1 ? 0 : 1;
        return 0;
    }

    function renderTruthTable() {
        if (!gateTruthTable) return;
        
        let html = `<table class="truth-table-sim">
            <thead>
                <tr>
                    <th>Input A</th>
                    ${selectedGate !== 'NOT' ? '<th>Input B</th>' : ''}
                    <th>Output Y</th>
                </tr>
            </thead>
            <tbody>`;
        
        const rows = selectedGate === "NOT" ? [[0], [1]] : [[0,0], [0,1], [1,0], [1,1]];
        rows.forEach(r => {
            const a = r[0];
            const b = selectedGate !== "NOT" ? r[1] : 0;
            const y = getGateOutput(selectedGate, a, b);
            
            let isActive = false;
            if (selectedGate === "NOT") {
                isActive = (a === gateA);
            } else {
                isActive = (a === gateA && b === gateB);
            }
            
            html += `<tr class="${isActive ? 'active-row' : ''}">
                <td>${a}</td>
                ${selectedGate !== 'NOT' ? `<td>${b}</td>` : ''}
                <td style="color: ${y === 1 ? 'var(--accent)' : '#ef4444'}">${y}</td>
            </tr>`;
        });
        
        html += `</tbody></table>`;
        gateTruthTable.innerHTML = html;
    }

    function drawLogicGates() {
        if (!logicCanvas || activePanelId !== "simulator-panel") return;
        const ctx = logicCanvas.getContext("2d");
        const w = logicCanvas.width;
        const h = logicCanvas.height;

        ctx.fillStyle = "#05050d";
        ctx.fillRect(0, 0, w, h);

        const outY = getGateOutput(selectedGate, gateA, gateB);

        let nodeA = { x: 80, y: selectedGate === "NOT" ? 190 : 130 };
        let nodeB = { x: 80, y: 250 };
        let gateCenter = { x: 260, y: 190 };
        let nodeOut = { x: 420, y: 190 };

        // 1. Draw Wires
        ctx.lineWidth = 4;
        
        ctx.strokeStyle = gateA === 1 ? "rgba(0, 242, 254, 0.9)" : "rgba(255, 255, 255, 0.08)";
        ctx.shadowColor = gateA === 1 ? "rgba(0, 242, 254, 0.4)" : "transparent";
        ctx.shadowBlur = gateA === 1 ? 6 : 0;
        ctx.beginPath();
        ctx.moveTo(nodeA.x, nodeA.y);
        ctx.lineTo(gateCenter.x - 50, nodeA.y);
        ctx.stroke();

        if (selectedGate !== "NOT") {
            ctx.strokeStyle = gateB === 1 ? "rgba(0, 242, 254, 0.9)" : "rgba(255, 255, 255, 0.08)";
            ctx.shadowColor = gateB === 1 ? "rgba(0, 242, 254, 0.4)" : "transparent";
            ctx.shadowBlur = gateB === 1 ? 6 : 0;
            ctx.beginPath();
            ctx.moveTo(nodeB.x, nodeB.y);
            ctx.lineTo(gateCenter.x - 50, nodeB.y);
            ctx.stroke();
        }

        ctx.strokeStyle = outY === 1 ? "rgba(236, 72, 153, 0.9)" : "rgba(255, 255, 255, 0.08)";
        ctx.shadowColor = outY === 1 ? "rgba(236, 72, 153, 0.4)" : "transparent";
        ctx.shadowBlur = outY === 1 ? 6 : 0;
        ctx.beginPath();
        ctx.moveTo(gateCenter.x + 50, nodeOut.y);
        ctx.lineTo(nodeOut.x, nodeOut.y);
        ctx.stroke();

        ctx.shadowBlur = 0; 

        // 2. Wires Moving Charges
        logicTime += 0.55;
        const speed = 2.5;
        const dotOffset = (logicTime * speed) % 40;

        if (gateA === 1) {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            const len = (gateCenter.x - 50) - nodeA.x;
            for (let d = dotOffset; d < len; d += 40) {
                ctx.arc(nodeA.x + d, nodeA.y, 3, 0, Math.PI*2);
            }
            ctx.fill();
        }

        if (selectedGate !== "NOT" && gateB === 1) {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            const len = (gateCenter.x - 50) - nodeB.x;
            for (let d = dotOffset; d < len; d += 40) {
                ctx.arc(nodeB.x + d, nodeB.y, 3, 0, Math.PI*2);
            }
            ctx.fill();
        }

        if (outY === 1) {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            const len = nodeOut.x - (gateCenter.x + 50);
            for (let d = dotOffset; d < len; d += 40) {
                ctx.arc((gateCenter.x + 50) + d, nodeOut.y, 3, 0, Math.PI*2);
            }
            ctx.fill();
        }

        // 3. Switch nodes
        ctx.fillStyle = gateA === 1 ? "#10b981" : "#ef4444";
        ctx.beginPath();
        ctx.arc(nodeA.x, nodeA.y, 16, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px Outfit, Inter";
        ctx.textAlign = "center";
        ctx.fillText(gateA.toString(), nodeA.x, nodeA.y + 4);
        ctx.font = "bold 11px Outfit, Inter";
        ctx.fillText("Switch A", nodeA.x, nodeA.y - 22);

        if (selectedGate !== "NOT") {
            ctx.fillStyle = gateB === 1 ? "#10b981" : "#ef4444";
            ctx.beginPath();
            ctx.arc(nodeB.x, nodeB.y, 16, 0, Math.PI*2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#fff";
            ctx.font = "bold 12px Outfit, Inter";
            ctx.fillText(gateB.toString(), nodeB.x, nodeB.y + 4);
            ctx.font = "bold 11px Outfit, Inter";
            ctx.fillText("Switch B", nodeB.x, nodeB.y - 22);
        }

        // 4. Gate Shape
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "var(--accent)";
        ctx.fillStyle = "rgba(13, 13, 30, 0.9)";
        ctx.beginPath();

        const gx = gateCenter.x;
        const gy = gateCenter.y;

        if (selectedGate === "AND") {
            ctx.moveTo(gx - 40, gy - 40);
            ctx.lineTo(gx - 10, gy - 40);
            ctx.arc(gx - 10, gy, 40, -Math.PI/2, Math.PI/2);
            ctx.lineTo(gx - 40, gy + 40);
            ctx.closePath();
            ctx.stroke();
            ctx.fill();

            ctx.fillStyle = "#fff";
            ctx.font = "bold 13px Outfit, Inter";
            ctx.fillText("AND", gx - 8, gy + 4);
        } 
        else if (selectedGate === "OR") {
            ctx.moveTo(gx - 45, gy - 40);
            ctx.quadraticCurveTo(gx - 20, gy - 40, gx + 5, gy - 40);
            ctx.quadraticCurveTo(gx + 30, gy - 10, gx + 45, gy);
            ctx.quadraticCurveTo(gx + 30, gy + 10, gx + 5, gy + 40);
            ctx.quadraticCurveTo(gx - 20, gy + 40, gx - 45, gy + 40);
            ctx.quadraticCurveTo(gx - 30, gy, gx - 45, gy - 40);
            ctx.closePath();
            ctx.stroke();
            ctx.fill();

            ctx.fillStyle = "#fff";
            ctx.font = "bold 13px Outfit, Inter";
            ctx.fillText("OR", gx - 5, gy + 4);
        } 
        else if (selectedGate === "NOT") {
            ctx.moveTo(gx - 40, gy - 35);
            ctx.lineTo(gx + 15, gy);
            ctx.lineTo(gx - 40, gy + 35);
            ctx.closePath();
            ctx.stroke();
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(gx + 22, gy, 7, 0, Math.PI*2);
            ctx.stroke();
            ctx.fillStyle = "var(--bg-1)";
            ctx.fill();

            ctx.fillStyle = "#fff";
            ctx.font = "bold 12px Outfit, Inter";
            ctx.fillText("NOT", gx - 15, gy + 4);
        }

        // 5. Output Node
        ctx.fillStyle = outY === 1 ? "#ec4899" : "#64748b";
        ctx.beginPath();
        ctx.arc(nodeOut.x, nodeOut.y, 14, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px Outfit, Inter";
        ctx.fillText(outY.toString(), nodeOut.x, nodeOut.y + 4);
        ctx.font = "bold 11px Outfit, Inter";
        ctx.fillText("Output Y", nodeOut.x, nodeOut.y - 20);

        // Animation frame loop
        if (activePanelId === "simulator-panel" && document.querySelector(".sim-tab-btn[data-sim-tab='logic-gates-sim']").classList.contains("active")) {
            requestAnimationFrame(drawLogicGates);
        }
    }

    if (logicCanvas) {
        logicCanvas.addEventListener("click", (e) => {
            const rect = logicCanvas.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;

            let distA = Math.sqrt((clickX - 80)**2 + (clickY - (selectedGate === "NOT" ? 190 : 130))**2);
            if (distA < 18) {
                gateA = gateA === 1 ? 0 : 1;
                renderTruthTable();
                drawLogicGates();
                return;
            }

            if (selectedGate !== "NOT") {
                let distB = Math.sqrt((clickX - 80)**2 + (clickY - 250)**2);
                if (distB < 18) {
                    gateB = gateB === 1 ? 0 : 1;
                    renderTruthTable();
                    drawLogicGates();
                }
            }
        });
    }

    renderTruthTable();

    // --- SUB-TAB 3: LCR CIRCUIT RESONANCE SIMULATOR ---
    const lcrCircuitCanvas = document.getElementById("lcr-circuit-canvas");
    const lcrCurveCanvas = document.getElementById("lcr-curve-canvas");

    const lcrRSlider = document.getElementById("lcr-r-slider");
    const lcrLSlider = document.getElementById("lcr-l-slider");
    const lcrCSlider = document.getElementById("lcr-c-slider");
    const lcrFSlider = document.getElementById("lcr-f-slider");

    const lcrRVal = document.getElementById("lcr-r-val");
    const lcrLVal = document.getElementById("lcr-l-val");
    const lcrCVal = document.getElementById("lcr-c-val");
    const lcrFVal = document.getElementById("lcr-f-val");

    const lcrFrCalc = document.getElementById("lcr-fr-calc");
    const lcrQCalc = document.getElementById("lcr-q-calc");
    const lcrBwCalc = document.getElementById("lcr-bw-calc");

    let lcrTime = 0;

    function updateLCRResonance() {
        if (!lcrCircuitCanvas || !lcrCurveCanvas || activePanelId !== "simulator-panel") return;

        const R = parseFloat(lcrRSlider.value);
        const L_mH = parseFloat(lcrLSlider.value);
        const C_uF = parseFloat(lcrCSlider.value);
        const f = parseFloat(lcrFSlider.value);

        lcrRVal.textContent = R + " Ω";
        lcrLVal.textContent = L_mH + " mH";
        lcrCVal.textContent = C_uF + " µF";
        lcrFVal.textContent = f + " Hz";

        const L = L_mH * 1e-3; 
        const C = C_uF * 1e-6; 

        // resonance frequency
        const fr = 1 / (2 * Math.PI * Math.sqrt(L * C));
        lcrFrCalc.textContent = fr.toFixed(1) + " Hz";

        // Quality factor
        const omega_r = 2 * Math.PI * fr;
        const Q = (omega_r * L) / R;
        lcrQCalc.textContent = Q.toFixed(2);

        // Bandwidth
        const df = fr / Q;
        lcrBwCalc.textContent = df.toFixed(1) + " Hz";

        // impedance at current frequency
        const omega = 2 * Math.PI * f;
        const X_L = omega * L;
        const X_C = 1 / (omega * C);
        const Z = Math.sqrt(R*R + (X_L - X_C)**2);
        
        const V0 = 100; 
        const I0 = V0 / Z; 

        drawLCRCircuit(I0, f);
        drawLCRResonanceCurve(R, L, C, f, fr);

        if (activePanelId === "simulator-panel" && document.querySelector(".sim-tab-btn[data-sim-tab='lcr-resonance-sim']").classList.contains("active")) {
            lcrTime += 0.05;
            requestAnimationFrame(updateLCRResonance);
        }
    }

    function drawLCRCircuit(I0, f) {
        const ctx = lcrCircuitCanvas.getContext("2d");
        const w = lcrCircuitCanvas.width;
        const h = lcrCircuitCanvas.height;

        ctx.fillStyle = "#05050d";
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = 3;
        ctx.strokeRect(50, 30, w - 100, h - 80);

        // Resistor
        ctx.fillStyle = "#05050d";
        ctx.fillRect(40, 60, 20, 40);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        let ry = 60;
        ctx.moveTo(50, ry);
        ctx.lineTo(45, ry + 5);
        ctx.lineTo(55, ry + 12);
        ctx.lineTo(45, ry + 20);
        ctx.lineTo(55, ry + 28);
        ctx.lineTo(45, ry + 35);
        ctx.lineTo(50, ry + 40);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "10px Outfit, Inter";
        ctx.textAlign = "right";
        ctx.fillText("R (Resistor)", 35, 83);

        // Inductor
        ctx.fillStyle = "#05050d";
        ctx.fillRect(150, 20, 80, 20);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(150, 30);
        for (let i = 0; i < 4; i++) {
            ctx.arc(160 + i*15, 30, 8, Math.PI, 0, false);
        }
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText("L (Inductor)", 190, 15);

        // Capacitor
        ctx.fillStyle = "#05050d";
        ctx.fillRect(320, 60, 20, 40);
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(320, 80); ctx.lineTo(330, 80);
        ctx.moveTo(330, 65); ctx.lineTo(330, 95);
        ctx.moveTo(340, 65); ctx.lineTo(340, 95);
        ctx.moveTo(340, 80); ctx.lineTo(350, 80);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "left";
        ctx.fillText("C (Capacitor)", 355, 83);

        // AC Source
        const sx = w / 2;
        const sy = h - 50;
        ctx.fillStyle = "#05050d";
        ctx.beginPath();
        ctx.arc(sx, sy, 15, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = "#00f2fe";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy);
        ctx.quadraticCurveTo(sx - 4, sy - 6, sx, sy);
        ctx.quadraticCurveTo(sx + 4, sy + 6, sx + 8, sy);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText("AC Source (~)", sx, sy + 28);

        // Electrons flowing
        const normalizedI0 = Math.min(I0 / 12.0, 1.0); 
        const currentVal = Math.sin(2 * Math.PI * f * lcrTime * 0.15);
        
        ctx.fillStyle = `rgba(0, 242, 254, ${0.4 + normalizedI0*0.6})`;
        ctx.shadowColor = "#00f2fe";
        ctx.shadowBlur = normalizedI0 * 8;

        const electronCount = 20;
        const loopW = w - 100;
        const loopH = h - 80;
        const perimeter = 2 * loopW + 2 * loopH;

        for (let i = 0; i < electronCount; i++) {
            let pos = (i / electronCount) * perimeter;
            pos = (pos + currentVal * normalizedI0 * 45) % perimeter;
            if (pos < 0) pos += perimeter;

            let ex = 50;
            let ey = 30;
            if (pos < loopW) {
                ex = 50 + pos;
                ey = 30;
            } else if (pos < loopW + loopH) {
                ex = 50 + loopW;
                ey = 30 + (pos - loopW);
            } else if (pos < 2 * loopW + loopH) {
                ex = 50 + loopW - (pos - (loopW + loopH));
                ey = 30 + loopH;
            } else {
                ex = 50;
                ey = 30 + loopH - (pos - (2 * loopW + loopH));
            }

            ctx.beginPath();
            ctx.arc(ex, ey, 2.5 + normalizedI0*1.5, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.shadowBlur = 0; 
    }

    function drawLCRResonanceCurve(R, L, C, f, fr) {
        const ctx = lcrCurveCanvas.getContext("2d");
        const w = lcrCurveCanvas.width;
        const h = lcrCurveCanvas.height;

        ctx.fillStyle = "#05050d";
        ctx.fillRect(0, 0, w, h);

        const padX = 45;
        const padY = 30;
        const graphW = w - padX - 20;
        const graphH = h - padY - 20;

        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, padY);
        ctx.lineTo(padX, h - padY);
        ctx.lineTo(w - 20, h - padY);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "10px Outfit, Inter";
        ctx.textAlign = "center";
        ctx.fillText("AC Frequency f (Hz)", padX + graphW/2, h - 8);
        ctx.save();
        ctx.translate(12, padY + graphH/2);
        ctx.rotate(-Math.PI/2);
        ctx.fillText("Current I (A)", 0, 0);
        ctx.restore();

        const fStart = 10;
        const fEnd = 300;
        const maxI = 100 / R; 

        ctx.strokeStyle = "rgba(0, 242, 254, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        
        for (let freq = fStart; freq <= fEnd; freq += 2) {
            const omega = 2 * Math.PI * freq;
            const Z = Math.sqrt(R*R + (omega*L - 1/(omega*C))**2);
            const I = 100 / Z;

            const gx = padX + ((freq - fStart) / (fEnd - fStart)) * graphW;
            const gy = h - padY - (I / maxI) * graphH;

            if (freq === fStart) {
                ctx.moveTo(gx, gy);
            } else {
                ctx.lineTo(gx, gy);
            }
        }
        ctx.stroke();

        const rFreqX = padX + ((fr - fStart) / (fEnd - fStart)) * graphW;
        if (rFreqX >= padX && rFreqX <= w - 20) {
            ctx.strokeStyle = "rgba(16, 185, 129, 0.5)";
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rFreqX, padY);
            ctx.lineTo(rFreqX, h - padY);
            ctx.stroke();
            ctx.setLineDash([]);
            
            ctx.fillStyle = "#10b981";
            ctx.fillText(`fr = ${fr.toFixed(0)}Hz`, rFreqX, padY - 5);
        }

        const currOmega = 2 * Math.PI * f;
        const currZ = Math.sqrt(R*R + (currOmega*L - 1/(currOmega*C))**2);
        const currI = 100 / currZ;

        const curX = padX + ((f - fStart) / (fEnd - fStart)) * graphW;
        const curY = h - padY - (currI / maxI) * graphH;

        if (curX >= padX && curX <= w - 20) {
            ctx.fillStyle = "#00f2fe";
            ctx.shadowColor = "#00f2fe";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(curX, curY, 6, 0, Math.PI*2);
            ctx.fill();
            ctx.shadowBlur = 0; 
            
            ctx.fillStyle = "#fff";
            ctx.textAlign = "left";
            ctx.fillText(`f = ${f}Hz, I = ${currI.toFixed(2)}A`, curX + 10, curY - 5);
        }
    }

    if (lcrRSlider) {
        lcrRSlider.addEventListener("input", updateLCRResonance);
        lcrLSlider.addEventListener("input", updateLCRResonance);
        lcrCSlider.addEventListener("input", updateLCRResonance);
        lcrFSlider.addEventListener("input", updateLCRResonance);
    }

    // -------------------------------------------------------------
    // Interactive Calculator Setup
    // -------------------------------------------------------------
    const calcOptions = document.querySelectorAll(".calc-option");
    const calcWorkspace = document.getElementById("calculator-workspace");

    const calculators = {
        power: {
            title: "Lens Power & Focal Length Calculator",
            formula: "P = 1 / f (in meters)  or  P = 100 / f (in cm)",
            inputs: [
                { id: "focal-length", label: "Focal Length (f) in cm (e.g. 20 or -50)", type: "number", value: "20" }
            ],
            calculate: (inputs) => {
                const f = parseFloat(inputs["focal-length"]);
                if (!f) return "Enter valid focal length";
                
                const P = 100 / f;
                const lensType = f > 0 ? "Convex (उत्तल) Lens - Converging" : "Concave (अवतल) Lens - Diverging";
                
                return `Power: <b>${P.toFixed(2)} Diopters (D)</b><br>
                        <small style="color: #64748b;">Lens Type: ${lensType}<br>
                        Calculation: P = 100 / ${f} = ${P.toFixed(2)} D</small>`;
            }
        },
        coulomb: {
            title: "Coulomb's Force Calculator",
            formula: "F = (1 / 4πε₀) * (q₁ * q₂) / r²",
            inputs: [
                { id: "charge1", label: "Charge q₁ in μC (e.g. 2)", type: "number", value: "2" },
                { id: "charge2", label: "Charge q₂ in μC (e.g. -3)", type: "number", value: "-3" },
                { id: "distance", label: "Distance r in meters (e.g. 0.5)", type: "number", value: "0.5" }
            ],
            calculate: (inputs) => {
                const q1 = parseFloat(inputs["charge1"]) * 1e-6; // convert μC to C
                const q2 = parseFloat(inputs["charge2"]) * 1e-6;
                const r = parseFloat(inputs["distance"]);
                const k = 9e9; // 1 / 4πε₀
                
                if (r <= 0) return "Distance must be greater than 0";
                
                const F = k * Math.abs(q1 * q2) / (r * r);
                const nature = (q1 * q2) < 0 ? "Attractive (आकर्षण)" : "Repulsive (प्रतिकर्षण)";
                
                return `Force: <b>${F.toFixed(4)} Newtons (N)</b><br>
                        <small style="color: #64748b;">Nature: ${nature}<br>
                        Calculation: F = (9x10⁹) * (${q1.toExponential(1)} * ${q2.toExponential(1)}) / (${r})² = ${F.toFixed(4)} N</small>`;
            }
        },
        resonance: {
            title: "LCR Circuit Resonant Frequency",
            formula: "fr = 1 / (2π * √(L * C))",
            inputs: [
                { id: "inductance", label: "Inductance (L) in Henry (e.g. 2)", type: "number", value: "2" },
                { id: "capacitance", label: "Capacitance (C) in μF (e.g. 10)", type: "number", value: "10" }
            ],
            calculate: (inputs) => {
                const L = parseFloat(inputs["inductance"]);
                const C = parseFloat(inputs["capacitance"]) * 1e-6; // convert μF to F
                
                if (L <= 0 || C <= 0) return "L and C must be positive values";
                
                const fr = 1 / (2 * Math.PI * Math.sqrt(L * C));
                
                return `Resonant Frequency: <b>${fr.toFixed(2)} Hz (हर्ट्ज़)</b><br>
                        <small style="color: #64748b;">Calculation: fr = 1 / (2π * √(${L} * ${C.toExponential(1)})) = ${fr.toFixed(2)} Hz</small>`;
            }
        }
    };

    function loadCalculator(key) { if (!calcWorkspace) return;
        const calc = calculators[key];
        calcWorkspace.innerHTML = `
            <div class="calc-title">${calc.title}</div>
            <div class="calc-formula-display">Formula: ${calc.formula}</div>
            <div id="calc-inputs"></div>
            <div class="calc-result-box">
                <div style="font-weight: 600; color: #94a3b8;">Calculation Output:</div>
                <div class="result-val" id="calc-result">Result will appear here</div>
            </div>
        `;

        const inputsContainer = document.getElementById("calc-inputs");
        calc.inputs.forEach(inp => {
            const div = document.createElement("div");
            div.className = "input-group";
            div.innerHTML = `
                <label for="${inp.id}">${inp.label}</label>
                <input type="${inp.type}" id="${inp.id}" value="${inp.value}">
            `;
            inputsContainer.appendChild(div);
            
            const inputEl = div.querySelector("input");
            inputEl.addEventListener("input", runCalc);
        });

        function runCalc() {
            const inputsVal = {};
            calc.inputs.forEach(inp => {
                inputsVal[inp.id] = document.getElementById(inp.id).value;
            });
            document.getElementById("calc-result").innerHTML = calc.calculate(inputsVal);
        }

        runCalc();
    }

    if (calcWorkspace && calcOptions.length > 0) {
        calcOptions.forEach(opt => {
            opt.addEventListener("click", () => {
                calcOptions.forEach(o => o.classList.remove("active"));
                opt.classList.add("active");
                loadCalculator(opt.getAttribute("data-calc"));
            });
        });
        loadCalculator("power");
    }

    // -------------------------------------------------------------
    // Fullscreen support
    // -------------------------------------------------------------
    const fullscreenBtn = document.getElementById("fullscreenBtn");
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener("click", () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
                fullscreenBtn.querySelector("i").className = "fas fa-compress";
            } else {
                document.exitFullscreen();
                fullscreenBtn.querySelector("i").className = "fas fa-expand";
            }
        });
    }

    // -------------------------------------------------------------
    // General Accordion Click (for 2027 Predictions)
    // -------------------------------------------------------------
    document.addEventListener("click", (e) => {
        const header = e.target.closest(".accordion-header");
        if (!header) return;
        
        const parent = header.parentElement;
        const content = parent.querySelector(".accordion-content");
        const container = parent.parentElement;
        
        if (parent.classList.contains("active")) {
            parent.classList.remove("active");
            content.style.maxHeight = null;
        } else {
            container.querySelectorAll(".accordion-item").forEach(item => {
                item.classList.remove("active");
                item.querySelector(".accordion-content").style.maxHeight = null;
            });
            parent.classList.add("active");
            content.style.maxHeight = content.scrollHeight + "px";
        }
    });

    // -------------------------------------------------------------
    // Notes Sub-Tabs Handler
    // -------------------------------------------------------------
    const notesTabBtns = document.querySelectorAll(".notes-tab-btn");
    const notesSubPanels = document.querySelectorAll(".notes-sub-panel");
    notesTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetSubTab = btn.getAttribute("data-notes-tab");
            
            // Toggle active classes on tab buttons
            notesTabBtns.forEach(b => {
                b.classList.remove("active");
                b.style.color = "var(--muted)";
                b.style.borderBottomColor = "transparent";
            });
            btn.classList.add("active");
            btn.style.color = "var(--accent)";
            btn.style.borderBottomColor = "var(--accent)";
            
            // Toggle sub-panels display
            notesSubPanels.forEach(p => {
                if (p.id === targetSubTab) {
                    p.style.display = "block";
                    p.classList.add("active");
                } else {
                    p.style.display = "none";
                    p.classList.remove("active");
                }
            });
        });
    });

    // -------------------------------------------------------------
    // Click-to-Explain Glossary & Handler
    // -------------------------------------------------------------
    const derivationGlossary = {
        thin_lens: {
            title: "पतला लेंस (Thin Lens) क्या है?",
            eyebrow: "Basic Definition",
            basic: "पतला लेंस वह लेंस होता है जिसकी बीच की मोटाई (thickness) उसकी वक्रता त्रिज्याओं (R₁ और R₂) की तुलना में बहुत ही नगण्य (negligible) होती है। इससे हम लेंस के केंद्र से मापी गई दूरियों को सीधे उसके ध्रुव या प्रकाशिक केंद्र से मापा हुआ मान सकते हैं।"
        },
        refractive_index: {
            title: "अपवर्तनांक (Refractive Index - μ) क्या है?",
            eyebrow: "Basic Concept",
            basic: "अपवर्तनांक यह दर्शाता है कि कोई माध्यम प्रकाश की किरण को कितना मोड़ेगा (bend करेगा)। उदाहरण के लिए, कांच का अपवर्तनांक 1.5 है और हवा का 1 है। इसका मतलब है कि कांच में प्रकाश हवा की तुलना में 1.5 गुना धीमा हो जाता है, जिससे वह अभिलंब की तरफ झुक जाता है।"
        },
        radius_of_curvature: {
            title: "वक्रता त्रिज्या (Radius of Curvature - R₁, R₂)",
            eyebrow: "Geometric Concept",
            basic: "लेंस का प्रत्येक पृष्ठ (surface) किसी न किसी खोखले गोले (sphere) का हिस्सा होता है। उस गोले की त्रिज्या (radius) को ही उस पृष्ठ की वक्रता त्रिज्या कहते हैं। लेंस में दो वक्र पृष्ठ होते हैं, इसलिए R₁ और R₂ दो त्रिज्याएँ होती हैं।"
        },
        virtual_image: {
            title: "आभासी प्रतिबिंब (Virtual Image - I₁)",
            eyebrow: "Ray Optics Basic",
            basic: "जब प्रकाश किरणें वास्तव में किसी बिंदु पर नहीं मिलतीं, बल्कि मिलती हुई प्रतीत होती हैं, तो उसे आभासी प्रतिबिंब कहते हैं। यहाँ, पहले पृष्ठ से मुड़ने के बाद किरणें I₁ पर मिलती हुई लगती हैं, जो दूसरे पृष्ठ के लिए आभासी वस्तु (virtual object) का कार्य करता है।"
        },
        virtual_object: {
            title: "आभासी बिंब (Virtual Object)",
            eyebrow: "Advanced Ray Optics",
            basic: "लेंस के दूसरे पृष्ठ (surface) के लिए, पहले पृष्ठ द्वारा बनाया गया प्रतिबिंब I₁ एक वस्तु (object) की तरह काम करता है। चूँकि यह किरणें दूसरे पृष्ठ पर पड़ने से पहले ही I₁ की तरफ केंद्रित हो रही होती हैं, इसलिए इसे आभासी वस्तु कहा जाता है।"
        },
        refraction_formula: {
            title: "गोलीय पृष्ठ पर अपवर्तन सूत्र",
            eyebrow: "Mathematical Foundation",
            basic: "गोलीय सतह पर अपवर्तन का सामान्य सूत्र होता है: <b>μ₂/v - μ₁/u = (μ₂ - μ₁)/R</b>.<br><br>चूँकि यहाँ प्रकाश हवा (माध्यम 1, अपवर्तनांक = 1) से लेंस के कांच (माध्यम 2, अपवर्तनांक = μ) में जा रहा है, इसलिए μ₂ की जगह <b>μ</b> और μ₁ की जगह <b>1</b> रखने पर समीकरण 1 बनता है: <b>μ/v₁ - 1/u = (μ - 1)/R₁</b>।"
        },
        equation_1: {
            title: "समीकरण (1) का सरल विश्लेषण",
            eyebrow: "Equation 1 Breakdown",
            basic: "यह समीकरण पहले पृष्ठ (त्रिज्या R₁) से प्रकाश के अपवर्तन को दिखाता है।<br><br><b>μ/v₁</b>: लेंस के माध्यम (μ) में प्रतिबिंब दूरी v₁ का प्रभाव।<br><b>- 1/u</b>: हवा (1) में बिंब दूरी u का प्रभाव।<br><b>(μ - 1)/R₁</b>: पहले पृष्ठ की वक्रता और अपवर्तनांक के कारण होने वाला विचलन।"
        },
        equation_2: {
            title: "समीकरण (2) का सरल विश्लेषण",
            eyebrow: "Equation 2 Breakdown",
            basic: "यह समीकरण दूसरे पृष्ठ (त्रिज्या R₂) से प्रकाश के अपवर्तन को दिखाता है। यहाँ प्रकाश कांच (μ) से निकलकर पुनः हवा (1) में जा रहा है।<br><br><b>1/v</b>: हवा (1) में अंतिम प्रतिबिंब दूरी v का प्रभाव।<br><b>- μ/v₁</b>: कांच (μ) में आभासी बिंब दूरी v₁ का प्रभाव।<br><b>-(μ - 1)/R₂</b>: दूसरे पृष्ठ की वक्रता के कारण होने वाला विचलन।"
        },
        sign_convention: {
            title: "चिह्न परिपाटी (Sign Convention)",
            eyebrow: "Ray Optics Rules",
            basic: "प्रकाश की दिशा में मापी गई दूरियां धनात्मक (+) ली जाती हैं और विपरीत दिशा में ऋणात्मक (-) ली जाती हैं। मुख्य अक्ष के ऊपर की ऊँचाई धनात्मक और नीचे की ऋणात्मक होती है। समीकरण (2) में अपवर्तन सूत्र लगाते समय दूरियों को इसी नियम के अनुसार रखा गया है।"
        },
        cancel_term: {
            title: "μ/v₁ पद का विलोपन (Cancellation of μ/v₁)",
            eyebrow: "Math Optimization",
            basic: "जब हम समीकरण (1) और (2) को जोड़ते हैं:<br>समीकरण 1 में <b>+μ/v₁</b> है और समीकरण 2 में <b>-μ/v₁</b> है।<br>जोड़ने पर ये दोनों एक-दूसरे को काट (cancel) देते हैं। इससे समीकरण में से मुख्य प्रतिबिंब दूरी v₁ पूरी तरह से गायब हो जाती है, जो कि हमारे पास ज्ञात नहीं होती है। यह गणितीय सरलता के लिए अत्यंत आवश्यक कदम है।"
        }
    };

    document.addEventListener("click", (e) => {
        const termBtn = e.target.closest(".explain-word");
        if (termBtn) {
            const termId = termBtn.getAttribute("data-term");
            const glossaryItem = derivationGlossary[termId];
            if (glossaryItem) {
                openSideDrawer(glossaryItem.eyebrow, glossaryItem.title);
                panelBody.innerHTML = `
                    <div style="background: rgba(0, 242, 254, 0.05); border: 1px solid rgba(0, 242, 254, 0.15); border-radius: 12px; padding: 20px; color: #cbd5e1; line-height: 1.7; font-size: 14px;">
                        <p style="margin-bottom: 15px;">${glossaryItem.basic}</p>
                        <div style="background: rgba(255,255,255,0.02); border-radius: 8px; padding: 12px; font-size: 12.5px; border: 1px solid rgba(255,255,255,0.04); color: var(--muted);">
                            <i class="fas fa-info-circle"></i> <b>परीक्षा टिप:</b> बोर्ड परीक्षा में चित्र स्पष्ट बनाएं और समीकरणों को जोड़ने की प्रक्रिया को स्टेप-बाय-स्टेप लिखें।
                        </div>
                    </div>
                `;
            }
        }
    });

    // -------------------------------------------------------------
    // Initial Setup Page Routing & New Premium Integrations
// -------------------------------------------------------------
    if (typeof lessonData !== "undefined") {
        if (lessonData.lessonTitle) {
            const titleDisp = document.getElementById("lesson-title-display");
            if (titleDisp) titleDisp.textContent = lessonData.lessonTitle;
        }
    }

    // ── Dashboard Metrics Updater ──
    function updateDashboardMetrics() {
        // 1. Marked Easy count
        let easyCount = 0;
        for (let i = 0; i < 14; i++) {
            if (localStorage.getItem(`conf_${i}`) === "easy") {
                easyCount++;
            }
        }
        const progMetric = document.getElementById("progress-metric");
        if (progMetric) progMetric.textContent = `${easyCount} / 14`;

        // 2. Score metrics
        const scoreMetric = document.getElementById("score-metric");
        const savedAccuracy = localStorage.getItem("quiz_accuracy");
        if (scoreMetric) {
            if (savedAccuracy) {
                scoreMetric.textContent = savedAccuracy + "%";
            } else {
                scoreMetric.textContent = "Not Played";
            }
        }
    }

    // ── Dashboard Mirror Calculator Logic ──
    const dashCalcBtn = document.getElementById("dash-calc-btn");
    if (dashCalcBtn) {
        dashCalcBtn.addEventListener("click", () => {
            const u = parseFloat(document.getElementById("dash-calc-u").value);
            const f = parseFloat(document.getElementById("dash-calc-f").value);
            const resultDiv = document.getElementById("dash-calc-result");

            if (isNaN(u) || isNaN(f)) {
                resultDiv.innerHTML = `<span style="color:var(--danger)">Please enter valid numbers for u and f.</span>`;
                resultDiv.style.display = "block";
                return;
            }

            if (u === f) {
                resultDiv.innerHTML = `<span style="color:var(--danger)">Object is at focus (u = f). Image distance is at infinity (∞).</span>`;
                resultDiv.style.display = "block";
                return;
            }

            // v = (u * f) / (u - f)
            const v = (u * f) / (u - f);
            const m = -v / u;
            const nature = v > 0 ? "Virtual & Erect (दर्पण के पीछे, सीधा)" : "Real & Inverted (पर्दे पर, उल्टा)";
            
            resultDiv.innerHTML = `
                <h4 style="color: #00f2fe; margin-bottom: 10px; font-size: 15px;"><i class="fas fa-check"></i> Calculation Result:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px; font-size: 13.5px;">
                    <div><b>Image Distance (v):</b> <span style="color: #00f2fe; font-weight: bold;">${v.toFixed(2)} cm</span></div>
                    <div><b>Magnification (m):</b> <span style="color: #00f2fe; font-weight: bold;">${m.toFixed(2)}</span></div>
                    <div style="grid-column: span 2;"><b>Image Nature (प्रकृति):</b> <span style="color: #10b981; font-weight: bold;">${nature}</span></div>
                </div>
                <div style="background: rgba(255,255,255,0.02); padding: 10px; border-radius: 8px; font-size: 12.5px; border: 1px solid rgba(255,255,255,0.05); color: #cbd5e1;">
                    <b>Step-by-Step Proof:</b><br>
                    1. Mirror Formula: 1/f = 1/v + 1/u<br>
                    2. Rearranging: 1/v = 1/f - 1/u = 1/(${f}) - 1/(${u})<br>
                    3. Solving: v = (u * f) / (u - f) = (${u} * ${f}) / (${u} - ${f}) = ${v.toFixed(2)} cm<br>
                    4. Magnification: m = -v / u = -(${v.toFixed(2)}) / (${u}) = ${m.toFixed(2)}
                </div>
            `;
            resultDiv.style.display = "block";
        });
    }

    // ── Floating Formula Modal Logic ──
    const floatFormulaBtn = document.getElementById("floatingFormulaBtn");
    const formulaOverlay = document.getElementById("formulaOverlay");
    const closeFormulaOverlay = document.getElementById("closeFormulaOverlay");
    const formulaOverlayList = document.getElementById("formulaOverlayList");

    if (floatFormulaBtn && formulaOverlay && closeFormulaOverlay) {
        floatFormulaBtn.addEventListener("click", () => {
            // Render formula list dynamically with link tags routing back to slides
            if (formulaOverlayList) {
                formulaOverlayList.innerHTML = "";
                
                // Core formulas array
                const coreFormulas = [
                    { name: "दर्पण सूत्र (Mirror Formula)", latex: "1/f = 1/v + 1/u", desc: "Focal length, image aur object distance me relation", slides: [9, 11, 12] },
                    { name: "वक्रता त्रिज्या संबंध (Focal-Radius relation)", latex: "f = R / 2", desc: "Focus distance radius ki aadhi hoti hai", slides: [11] },
                    { name: "रेखीय आवर्धन (Linear Magnification)", latex: "m = -v / u = h_i / h_o", desc: "Image size aur height ka ratio", slides: [9, 10] },
                    { name: "स्नेल का नियम (Snell's Law)", latex: "μ = sin i / sin r", desc: "Refraction behavior boundary par", slides: [0] },
                    { name: "प्रकाश वर्ष (Light Year)", latex: "1 LY ≈ 9.46 × 10¹⁵ m", desc: "Light dwara 1 saal me travel ki gayi distance", slides: [8] },
                    { name: "तरंगदैर्ध्य सीमा (Visible Wavelengths)", latex: "3900 Å - 7800 Å", desc: "Visible range distance coordinates", slides: [1, 4] }
                ];
                
                coreFormulas.forEach(f => {
                    const item = document.createElement("div");
                    item.style.cssText = "padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.05);";
                    
                    const linkButtons = f.slides.map(sIdx => 
                        `<button class="formula-link-btn" onclick="window.jumpToSubjectiveSlide(${sIdx})">Go to Slide ${sIdx + 1}</button>`
                    ).join("");

                    item.innerHTML = `
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                            <b style="color: #00f2fe; font-size: 14.5px;">${f.name}</b>
                            <div>${linkButtons}</div>
                        </div>
                        <div style="font-family: 'Outfit', monospace; font-size: 15px; color: #fff; background: rgba(0,0,0,0.3); padding: 8px; border-radius: 6px; margin: 5px 0;">
                            ${f.latex}
                        </div>
                        <div style="color: #94a3b8; font-size: 12.5px;">${f.desc}</div>
                    `;
                    formulaOverlayList.appendChild(item);
                });
            }
            formulaOverlay.style.display = "flex";
        });

        closeFormulaOverlay.addEventListener("click", () => {
            formulaOverlay.style.display = "none";
        });

        // Close on clicking overlay background
        formulaOverlay.addEventListener("click", (e) => {
            if (e.target === formulaOverlay) formulaOverlay.style.display = "none";
        });
    }

    // Global slide jumping function
    window.jumpToSubjectiveSlide = function(sIdx) {
        if (sIdx >= 0 && sIdx < subjectiveSlides.length) {
            currentSubjSlideIdx = sIdx;
            
            // Hide formula sheet overlay
            const overlay = document.getElementById("formulaOverlay");
            if (overlay) overlay.style.display = "none";
            
            // Activate Q&A Slide panel
            const railBtn = document.querySelector("[data-panel=subjective-panel]");
            if (railBtn) railBtn.click();
            
            // Render slide content
            renderSubjectiveSlide();
            updateFooterControls();
        }
    };

    // ── Gamified Quiz Scorecard Integration ──
    const oldRenderQuizQuestion = renderQuizQuestion;
    renderQuizQuestion = function() {
        const container = document.getElementById("quiz-question-container");
        if (!container) return;
        
        if (currentQuizQuestionIdx >= lessonData.quizQuestions.length) {
            // Quiz is finished! Render the premium scorecard
            const accuracy = Math.round((quizScore / lessonData.quizQuestions.length) * 100);
            localStorage.setItem("quiz_accuracy", accuracy);
            updateDashboardMetrics();

            let advice = "Bhai, wapas slides ko achhe se padhie aur experiments kijiye!";
            if (accuracy >= 80) advice = "Excellent! Aapke basic concepts clear hain.";
            else if (accuracy >= 50) advice = "Good! Sign Convention aur Mirror properties slides wapas check kijiye.";

            container.innerHTML = `
                <div style="text-align: center; padding: 30px; background: rgba(255,255,255,0.01); border-radius: 20px; border: 1px solid rgba(255,255,255,0.05);">
                    <i class="fas fa-trophy" style="font-size: 50px; color: #f59e0b; margin-bottom: 15px;"></i>
                    <h3 style="font-size: 24px; color: #fff; margin-bottom: 10px;">Practice Quiz Completed!</h3>
                    
                    <div style="font-size: 40px; font-weight: 900; color: #00f2fe; margin: 20px 0;">
                        ${accuracy}% Accuracy
                    </div>
                    <p style="color: #cbd5e1; font-size: 14.5px; margin-bottom: 15px;">
                        Score: <b>${quizScore} / ${lessonData.quizQuestions.length}</b> Correct Answers
                    </p>
                    <div style="background: rgba(0,0,0,0.2); padding: 15px; border-radius: 12px; font-size: 13.5px; border: 1px solid rgba(255,255,255,0.04); margin-bottom: 20px;">
                        <b>Study Suggestion:</b> ${advice}
                    </div>
                    <button class="action-btn" onclick="location.reload();" style="width: 100%; padding: 12px;">Restart Quiz</button>
                </div>
            `;
            return;
        }
        // Otherwise load normal quiz rendering
        oldRenderQuizQuestion();
    };

    // ── 3D Flashcards swing animation ──
    const oldRenderFlashcard = renderFlashcard;
    renderFlashcard = function() {
        oldRenderFlashcard();
        const container = document.getElementById("flashcard-container");
        const card = container ? container.querySelector(".flashcard-card") : null;
        if (card) {
            // Add perspective styling for 3D flip
            card.style.transition = "transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)";
            card.style.transformStyle = "preserve-3d";
            
            // Remove click listener and rebind for 3D card rotation effect
            const clone = card.cloneNode(true);
            card.parentNode.replaceChild(clone, card);
            
            let isFlipped = false;
            clone.addEventListener("click", () => {
                isFlipped = !isFlipped;
                clone.style.transform = isFlipped ? "rotateY(180deg) scale(1.02)" : "rotateY(0deg)";
                
                // Toggle front/back text elements rotation
                const front = clone.querySelector(".flashcard-front");
                const back = clone.querySelector(".flashcard-back");
                if (front) front.style.backfaceVisibility = "hidden";
                if (back) {
                    back.style.backfaceVisibility = "hidden";
                    back.style.transform = "rotateY(180deg)";
                }
            });
        }
    };

    // Initialize Subjective Slides & render first slide
    renderSubjectiveSlide();

    // Update dashboard stats initially
    updateDashboardMetrics();

    // Default Router boot
    switchPanel("dashboard-panel");
});
