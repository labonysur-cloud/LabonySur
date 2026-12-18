window.addEventListener('load', () => {
    const loader = document.getElementById('loading-screen');
    if (loader) {
        loader.classList.add('hidden');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Subtle Scroll-Reveal for Futuristic Cards
    const revealTargets = document.querySelectorAll(
        '.bento-card, .project-card, .education-block, .stat-card, .cert-item, .activity-item, .paper-card, .research-entry, .resume-card'
    );
    if ('IntersectionObserver' in window && revealTargets.length > 0) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
        );
        revealTargets.forEach((el) => {
            el.classList.add('reveal-item');
            observer.observe(el);
        });
    }

    // Navbar scroll effect & mobile hamburger menu
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });

        const navLinks = navbar.querySelector('.nav-links');
        if (navLinks && !navbar.querySelector('.nav-toggle')) {
            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'nav-toggle';
            toggleBtn.setAttribute('aria-label', 'Toggle navigation menu');
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.innerHTML =
                '<span class="nav-toggle-bar"></span>' +
                '<span class="nav-toggle-bar"></span>' +
                '<span class="nav-toggle-bar"></span>';
            navbar.insertBefore(toggleBtn, navLinks);

            const closeMenu = () => {
                navbar.classList.remove('menu-open');
                toggleBtn.setAttribute('aria-expanded', 'false');
            };

            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = navbar.classList.toggle('menu-open');
                toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });

            navLinks.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', closeMenu);
            });

            document.addEventListener('click', (e) => {
                if (navbar.classList.contains('menu-open') && !navbar.contains(e.target)) {
                    closeMenu();
                }
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    closeMenu();
                }
            });
        }
    }

    // LeetCode Stats Fetcher
    // Using a public proxy since direct LeetCode API has CORS
    const leetCodeUsername = 'labony_sur';
    const totalSolvedEl = document.getElementById('lc-total');
    const rankingEl = document.getElementById('lc-ranking');

    if (totalSolvedEl) {
        fetch(`https://leetcode-stats-api.herokuapp.com/${leetCodeUsername}`)
            .then(response => response.json())
            .then(data => {
                if (data.status === 'success') {
                    totalSolvedEl.innerText = data.totalSolved;
                    rankingEl.innerText = data.ranking || 'N/A';
                } else {
                    totalSolvedEl.innerText = 'Profile Found';
                    rankingEl.innerText = '-';
                }
            })
            .catch(error => {
                console.error('Error fetching LeetCode stats:', error);
                totalSolvedEl.innerText = 'Check Profile';
            });
    }

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            const target = document.querySelector(targetId);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // AI Assistant Logic
    const petContainer = document.getElementById('ai-pet-container');
    const chatWindow = document.getElementById('ai-chat-window');
    const closeChatBtn = document.getElementById('close-chat');
    const sendBtn = document.getElementById('send-btn');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');

    let messagesContext = [];

    if (petContainer && chatWindow) {
        // Mount 3D Chrome Star Lolo
        if (!document.querySelector('script[data-lolo3d]')) {
            const loloScript = document.createElement('script');
            loloScript.type = 'module';
            loloScript.src = 'lolo3d.js';
            loloScript.setAttribute('data-lolo3d', 'true');
            document.body.appendChild(loloScript);
        }

        // Toggle chat window
        petContainer.addEventListener('click', () => {
            petContainer.classList.add('hidden');
            chatWindow.classList.remove('hidden');
        });

        closeChatBtn.addEventListener('click', () => {
            chatWindow.classList.add('hidden');
            petContainer.classList.remove('hidden');
            if (window.setLoloMood) window.setLoloMood('happy', 1800);
        });

        const appendMessage = (content, role) => {
            const msgDiv = document.createElement('div');
            msgDiv.classList.add('message', role === 'user' ? 'user-message' : 'ai-message');
            
            // Format text: Parse basic markdown into HTML
            let formattedContent = content
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
                .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic
                .replace(/\n/g, '<br>') // Line breaks
                .replace(/(<br>)*\s*-\s+/g, '<br> '); // Replace ugly dashes with sparkles
                
            msgDiv.innerHTML = formattedContent;
            
            chatMessages.appendChild(msgDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        };

        const showTyping = () => {
            const typingDiv = document.createElement('div');
            typingDiv.classList.add('typing-indicator');
            typingDiv.id = 'typing-indicator';
            typingDiv.innerHTML = '<span></span><span></span><span></span>';
            chatMessages.appendChild(typingDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        };

        const hideTyping = () => {
            const typingDiv = document.getElementById('typing-indicator');
            if (typingDiv) typingDiv.remove();
        };

        const sendMessage = async () => {
            const text = chatInput.value.trim();
            if (!text) return;

            // Add user message
            appendMessage(text, 'user');
            messagesContext.push({ role: 'user', content: text });
            chatInput.value = '';

            // Show typing indicator
            showTyping();

            try {
                // Call our Vercel Serverless Function securely
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: messagesContext })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.error || 'Network response was not ok');
                }
                
                const data = await response.json();
                const aiResponse = data.choices[0].message.content;
                
                hideTyping();
                appendMessage(aiResponse, 'assistant');
                messagesContext.push({ role: 'assistant', content: aiResponse });
                
            } catch (error) {
                console.error("Chat error:", error);
                hideTyping();
                
                let errorMsg = "Oops! I'm having trouble connecting right now.";
                
                if (window.location.protocol === 'file:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
                    errorMsg = "Oops! I can't connect while running locally. Please view this on your live Vercel deployment, or run 'vercel dev' locally!";
                } else if (error.message && error.message.includes("API key")) {
                    errorMsg = "Oops! The server is missing the Groq API key. Please add GROQ_API_KEY to your Vercel Environment Variables!";
                }
                
                appendMessage(errorMsg, 'assistant');
            }
        };

        sendBtn.addEventListener('click', sendMessage);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    // Contact Form Submission (Direct Web3Forms client-side fetch)
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const formStatus = document.getElementById('form-status');

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(contactForm);
            formData.append('access_key', '9089998d-a7c7-487d-b7be-be3e624227c4');

            const senderEmail = (formData.get('email') || '').toString().trim();
            const senderName = (formData.get('name') || '').toString().trim();
            if (senderEmail) {
                formData.append('replyto', senderEmail);
            }
            if (senderName) {
                formData.append('from_name', senderName);
            }

            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Sending...';
            submitBtn.disabled = true;

            if (formStatus) {
                formStatus.textContent = '';
                formStatus.className = 'form-status';
            }

            try {
                const response = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json().catch(() => ({}));

                if (response.ok && data.success) {
                    if (formStatus) {
                        formStatus.textContent = 'Success! Your message has been sent.';
                        formStatus.classList.add('success');
                    }
                    contactForm.reset();
                } else {
                    const errMsg = data.message || 'Failed to send message. Please try again.';
                    if (formStatus) {
                        formStatus.textContent = `Error: ${errMsg}`;
                        formStatus.classList.add('error');
                    }
                }
            } catch (error) {
                console.error('Contact form submission error:', error);
                if (formStatus) {
                    formStatus.textContent = 'Something went wrong. Please try again.';
                    formStatus.classList.add('error');
                }
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});
