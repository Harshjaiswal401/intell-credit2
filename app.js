document.addEventListener('DOMContentLoaded', () => {

    // Intersection Observer for Scroll Animations
    const scrollContainer = document.querySelector('.main-content');
    if (scrollContainer) {
        const scrollObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('show');
                    scrollObserver.unobserve(entry.target);
                }
            });
        }, {
            root: scrollContainer,
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        document.querySelectorAll('.scroll-animate').forEach((el) => {
            scrollObserver.observe(el);
        });

        // 3D Parallax Background Effect
        const bgShapes = document.querySelectorAll('.bg-shape');
        scrollContainer.addEventListener('scroll', () => {
            const scrollY = scrollContainer.scrollTop;
            bgShapes.forEach((shape, index) => {
                const speed = (index + 1) * 0.15; // Different speeds for depth
                const yPos = -(scrollY * speed);
                // Extract current transform to keep rotateZ animated by CSS
                shape.style.transform = `translate3d(0, ${yPos}px, 0)`;
            });
        });
    }

    // Theme Toggle Logic
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
        const themeIcon = themeBtn.querySelector('i');
        
        // Initial setup based on localStorage
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-sun';
        }

        themeBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            if (currentTheme === 'dark') {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
                if (themeIcon) themeIcon.className = 'fa-solid fa-moon';
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                if (themeIcon) themeIcon.className = 'fa-solid fa-sun';
            }
        });
    }

    // Time & Date Header
    const datetimeDisplay = document.getElementById('datetimeDisplay');
    function updateTime() {
        const now = new Date();
        const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        datetimeDisplay.textContent = now.toLocaleDateString('en-IN', options);
    }
    setInterval(updateTime, 60000);
    updateTime();

    // Navigation Switcher
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.view-section');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            sections.forEach(sec => sec.classList.remove('active'));
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // API Fetches
    fetchDashboardMetrics();
    fetchRecentApplications();

    function fetchDashboardMetrics() {
        fetch('/api/dashboard')
            .then(res => res.json())
            .then(data => {
                document.getElementById('dash-active-apps').textContent = data.activeApplications;
                const trendActive = document.getElementById('trend-active-apps');
                trendActive.innerHTML = `<i class="fa-solid fa-arrow-${data.activeTrend.positive ? 'up' : 'down'}"></i> ${data.activeTrend.value}% ${data.activeTrend.text}`;
                trendActive.className = `trend ${data.activeTrend.positive ? 'positive' : 'negative'}`;

                document.getElementById('dash-time-saved').textContent = data.processingTimeSaved + ' hrs';
                const trendTime = document.getElementById('trend-time-saved');
                trendTime.innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${data.timeTrend.text}`;

                document.getElementById('dash-high-risk').textContent = data.highRiskAlerts;
                const trendRisk = document.getElementById('trend-high-risk');
                trendRisk.innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${data.alertTrend.text}`;
            })
            .catch(err => console.error('Error fetching dashboard metrics:', err));
    }

    function fetchRecentApplications() {
        fetch('/api/recent-applications')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('recent-apps-body');
                tbody.innerHTML = '';
                data.forEach(app => {
                    const tr = document.createElement('tr');
                    
                    let statusClass = 'processing';
                    if (app.status === 'Manual Review') statusClass = 'review';
                    if (app.status === 'CAM Ready') statusClass = 'ready';

                    let confHtml = app.confidence ? `${app.confidence}%` : '--';
                    if (app.alert) {
                        confHtml += ` <i class="fa-solid fa-circle-exclamation text-red" title="${app.alert}"></i>`;
                    }

                    tr.innerHTML = `
                        <td>${app.entityName}</td>
                        <td>${app.requestedLimit}</td>
                        <td>${app.sector}</td>
                        <td><span class="status-badge ${statusClass}">${app.status}</span></td>
                        <td>${confHtml}</td>
                    `;
                    tbody.appendChild(tr);
                });
            })
            .catch(err => console.error('Error fetching recent applications:', err));
    }

    // Drag and Drop Logic with Upload
    const dropZones = document.querySelectorAll('.drop-zone');
    
    dropZones.forEach(zone => {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('dragover');
        });

        zone.addEventListener('dragleave', () => {
            zone.classList.remove('dragover');
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                uploadFile(zone, files[0]);
            }
        });

        const browseBtn = zone.querySelector('.btn-link');
        if (browseBtn) {
            browseBtn.addEventListener('click', () => {
                const input = document.createElement('input');
                input.type = 'file';
                input.onchange = e => {
                    if (e.target.files.length > 0) {
                        uploadFile(zone, e.target.files[0]);
                    }
                };
                input.click();
            });
        }
    });

    function uploadFile(zone, file) {
        const p = zone.querySelector('p');
        const originalText = p.textContent;
        p.textContent = `Uploading "${file.name}"...`;
        p.style.color = "var(--info-color)";

        const formData = new FormData();
        formData.append('document', file);

        fetch('/api/upload', {
            method: 'POST',
            body: formData
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                p.textContent = `File "${data.file.originalName}" Processed!`;
                p.style.color = "var(--success-color)";
            } else {
                p.textContent = `Upload failed.`;
                p.style.color = "var(--danger-color)";
            }
            setTimeout(() => {
                p.textContent = originalText;
                p.style.color = "var(--text-primary)";
            }, 3000);
        })
        .catch(err => {
            console.error('Upload error:', err);
            p.textContent = `Error uploading file`;
            p.style.color = "var(--danger-color)";
            setTimeout(() => {
                p.textContent = originalText;
                p.style.color = "var(--text-primary)";
            }, 3000);
        });
    }

    // Button Interactivity
    const btnNotifications = document.getElementById('btn-notifications');
    if (btnNotifications) {
        btnNotifications.addEventListener('click', () => {
            alert('Notifications: \n1. Aditya Auto CAM is ready\n2. New regulatory update from RBI\n3. KYC pending for Navin Tech');
        });
    }

    const btnViewAll = document.getElementById('btn-view-all');
    if (btnViewAll) {
        btnViewAll.addEventListener('click', () => {
            alert('Redirecting to full Applications List...');
        });
    }

    const btnRefreshCrawl = document.getElementById('btn-refresh-crawl');
    if (btnRefreshCrawl) {
        btnRefreshCrawl.addEventListener('click', () => {
            const icon = btnRefreshCrawl.querySelector('i');
            icon.classList.add('fa-spin');
            setTimeout(() => {
                icon.classList.remove('fa-spin');
                alert('Web crawl feeds updated successfully!');
            }, 1000);
        });
    }

    const btnSaveNotes = document.getElementById('btn-save-notes');
    if (btnSaveNotes) {
        btnSaveNotes.addEventListener('click', () => {
            const textarea = document.querySelector('.insight-textarea');
            const note = textarea.value.trim();
            
            if (!note) {
                alert('Please enter a note before saving.');
                return;
            }

            const originalText = btnSaveNotes.textContent;
            btnSaveNotes.textContent = 'Saving...';
            btnSaveNotes.disabled = true;

            fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ note })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    alert(data.message);
                    textarea.value = '';
                } else {
                    alert('Error saving note.');
                }
            })
            .catch(err => {
                console.error(err);
                alert('Network error.');
            })
            .finally(() => {
                btnSaveNotes.textContent = originalText;
                btnSaveNotes.disabled = false;
            });
        });
    }

    const btnExportCam = document.getElementById('btn-export-cam');
    if (btnExportCam) {
        btnExportCam.addEventListener('click', () => {
            const originalText = btnExportCam.innerHTML;
            btnExportCam.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating PDF...';
            
            setTimeout(() => {
                btnExportCam.innerHTML = originalText;
                alert('CAM exported successfully! (Simulated download)');
            }, 1500);
        });
    }

    // AI Helpdesk Logic
    const aiToggleBtn = document.getElementById('btn-ai-toggle');
    const aiChatWindow = document.getElementById('ai-chat-window');
    const aiCloseBtn = document.getElementById('btn-close-chat');
    const aiChatInput = document.getElementById('ai-chat-input');
    const aiSendBtn = document.getElementById('btn-send-message');
    const aiMessagesContainer = document.getElementById('ai-chat-messages');
    
    let chatHistory = [];

    if (aiToggleBtn && aiChatWindow) {
        aiToggleBtn.addEventListener('click', () => {
            aiChatWindow.classList.add('open');
            aiChatInput.focus();
        });

        aiCloseBtn.addEventListener('click', () => {
            aiChatWindow.classList.remove('open');
        });

        const appendMessage = (text, sender) => {
            const msgDiv = document.createElement('div');
            msgDiv.className = `ai-message ${sender}`;
            msgDiv.textContent = text;
            aiMessagesContainer.appendChild(msgDiv);
            aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;
        };

        const showTypingIndicator = () => {
            const id = 'typing-' + Date.now();
            const typingDiv = document.createElement('div');
            typingDiv.className = 'typing-indicator system';
            typingDiv.id = id;
            typingDiv.innerHTML = `
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            `;
            aiMessagesContainer.appendChild(typingDiv);
            aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;
            return id;
        };

        const removeTypingIndicator = (id) => {
            const el = document.getElementById(id);
            if (el) el.remove();
        };

        const handleSendAI = async () => {
            const text = aiChatInput.value.trim();
            if (!text) return;

            // User message
            appendMessage(text, 'user');
            chatHistory.push({ role: 'user', content: text });
            aiChatInput.value = '';

            // Show typing
            const typingId = showTypingIndicator();

            try {
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: chatHistory })
                });
                const data = await response.json();
                
                removeTypingIndicator(typingId);

                if (data.reply) {
                    appendMessage(data.reply.content, 'system');
                    chatHistory.push(data.reply);
                } else {
                    appendMessage(data.error || 'Sorry, an error occurred in processing your request.', 'system');
                }
            } catch (err) {
                console.error(err);
                removeTypingIndicator(typingId);
                appendMessage('Network error communicating with AI server.', 'system');
            }
        };

        aiSendBtn.addEventListener('click', handleSendAI);
        aiChatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSendAI();
        });
    }
});
