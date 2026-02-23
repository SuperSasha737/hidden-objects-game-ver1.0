document.addEventListener('DOMContentLoaded', () => {
    const gameContainer = document.getElementById('game-container');
    const darkOverlay = document.getElementById('dark-overlay');
    const targetListUl = document.getElementById('target-list');
    const foundCountSpan = document.getElementById('found-count');
    const totalCountSpan = document.getElementById('total-count');
    const messageP = document.getElementById('message');
    const cursorTracker = document.getElementById('cursor-tracker');
    const items = document.querySelectorAll('.game-item');
    const winScreen = document.createElement('div');
    const soundEffect = document.getElementById('item-found-sound');
    const timerDisplay = document.createElement('div'); 
    
    let timerInterval;
    let startTime;
    let elapsedTime = 0;
    timerDisplay.id = 'game-timer';
    timerDisplay.style.position = 'absolute';
    timerDisplay.style.top = '10px';
    timerDisplay.style.right = '10px';
    timerDisplay.style.color = 'white';
    timerDisplay.style.fontSize = '1.5em';
    timerDisplay.style.zIndex = '20';
    gameContainer.appendChild(timerDisplay); 
    
    // --- КОНФИГУРАЦИЯ ИГРЫ --- //
    
    const TARGET_ITEMS = [
        { id: 'item-key', name: 'Ключ' },
        { id: 'item-book', name: 'Книга' },
        { id: 'item-cup', name: 'Чашка' }
    ];

    const ITEM_HITS = {
        'item-key': { 
            centerX: 157, centerY: 527, 
            radius: 75 
        },
        'item-book': { 
            centerX: 745, centerY: 540, 
            radius: 50
        },
        'item-cup': { 
            centerX: 410, centerY: 353, 
            radius: 50
        }
    };
    
    let foundCount = 0;
    
    function formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    function updateTimer() {
        elapsedTime = Date.now() - startTime;
        timerDisplay.textContent = `Время: ${formatTime(elapsedTime)}`;
    }
    
    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        startTime = Date.now() - elapsedTime; // Восстанавливаем время, если это перезапуск
        timerInterval = setInterval(updateTimer, 1000); 
        updateTimer(); 
    }

    function stopTimer() {
        if (timerInterval) clearInterval(timerInterval);
    }

    // --- ПЕРЕЗАПУСК --- //
    
    function restartGame() {
        stopTimer(); 
        
        foundCount = 0;
        elapsedTime = 0;

        targetListUl.innerHTML = ''; 
        items.forEach(item => {
            item.dataset.found = 'false';
            item.style.border = '2px solid transparent'; 
        });
        
        if (winScreen.parentNode) {
            winScreen.remove();
        }
        
        initializeUI();
        messageP.textContent = "Игра началась. Ищите предметы!";
        darkOverlay.style.background = 'radial-gradient(circle at var(--mouse-x) var(--mouse-y), transparent 100px, rgba(0, 0, 0, 0.9) 400px)';

        setupListeners();
        startTimer()
        
        
        console.log("Игра перезапущена.");
    }

    function initializeUI() {
        totalCountSpan.textContent = TARGET_ITEMS.length;
        foundCountSpan.textContent = foundCount;

        TARGET_ITEMS.forEach(item => {
            const li = document.createElement('li');
            li.id = `list-${item.id}`;
            li.textContent = item.name;
            targetListUl.appendChild(li);
        });
    }

    // --- ФОНАРИК --- //

    gameContainer.addEventListener('mousemove', (e) => {
        const mouseX = e.clientX;
        const mouseY = e.clientY;

        gameContainer.style.setProperty('--mouse-x', `${mouseX}px`);
        gameContainer.style.setProperty('--mouse-y', `${mouseY}px`);
        
        cursorTracker.style.left = `${mouseX}px`;
        cursorTracker.style.top = `${mouseY}px`;

        checkItemVisibility(mouseX, mouseY);
    });

    // --- ПОИСК --- //
    
    function checkItemVisibility(mouseX, mouseY) {
        const currentFlashlightX = mouseX;
        const currentFlashlightY = mouseY;

        items.forEach(item => {
            if (item.dataset.found === 'true') return;

            const itemId = item.id;
            const hitConfig = ITEM_HITS[itemId];
            
            const sceneRect = document.getElementById('scene').getBoundingClientRect();
            
            const itemCenterX = hitConfig.centerX + sceneRect.left - gameContainer.getBoundingClientRect().left;
            const itemCenterY = hitConfig.centerY + sceneRect.top - gameContainer.getBoundingClientRect().top;

            const dx = itemCenterX - currentFlashlightX;
            const dy = itemCenterY - currentFlashlightY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < hitConfig.radius) {
                item.style.border = '2px solid lime'; 
            } else {
                item.style.border = '2px solid transparent';
            }
        });
    }

    function handleItemClick(event) {
        const itemElement = event.currentTarget;
        const itemId = itemElement.id;
        const itemName = itemElement.dataset.name;
        
        if (itemElement.dataset.found === 'true') {
            messageP.textContent = `${itemName} уже найден.`;
            return;
        }

        const sceneRect = document.getElementById('scene').getBoundingClientRect();
        
        const clickXInScene = event.clientX - sceneRect.left;
        const clickYInScene = event.clientY - sceneRect.top;
        
        const hitConfig = ITEM_HITS[itemId];
        
        const dx = clickXInScene - hitConfig.centerX;
        const dy = clickYInScene - hitConfig.centerY;
        const clickDistance = Math.sqrt(dx * dx + dy * dy);

        if (clickDistance < hitConfig.radius) {
            itemElement.dataset.found = 'true';
            foundCount++;
            foundCountSpan.textContent = foundCount;
            if (soundEffect) {
                soundEffect.currentTime = 0;
                soundEffect.play().catch(e => console.warn("Не удалось воспроизвести звук:", e));
            }
            
            const listItem = document.getElementById(`list-${itemId}`);
            if (listItem) {
                listItem.classList.add('found');
            }
            
            messageP.textContent = `Отлично! Вы нашли: ${itemName}!`;
            
            if (foundCount === TARGET_ITEMS.length) {
                handleWin();
            }
        } else {
            messageP.textContent = `Вы кликнули неточно. Попробуйте осветить ${itemName} лучше.`;
        }
    }

    function handleWin() {
        stopTimer(); 
        const finalTime = formatTime(elapsedTime);
        messageP.textContent = `ПОБЕДА! Вы нашли все предметы за ${finalTime}!`;
        darkOverlay.style.background = 'none';
        showWinScreen();
    }
    
    function showWinScreen() {
        winScreen.id = 'win-screen';
        winScreen.innerHTML = `
            <h1>ПОБЕДА!</h1>
            <p>Вы успешно нашли все спрятанные предметы в темноте.</p>
            <button id="restart-button">Начать заново</button> 
        `;
        document.body.appendChild(winScreen);
        
        const restartButton = document.getElementById('restart-button');
        restartButton.addEventListener('click', restartGame);
    }
    
    function setupListeners() {
        items.forEach(item => {
            item.removeEventListener('click', handleItemClick);
            item.addEventListener('click', handleItemClick);
        });
    }
    
    // --- ЗАПУСК --- //
    startTimer();
    initializeUI();
    setupListeners();
    
    // Инициализация положения курсора
    cursorTracker.style.left = '50vw';
    cursorTracker.style.top = '50vh';
    gameContainer.style.setProperty('--mouse-x', '50vw');
    gameContainer.style.setProperty('--mouse-y', '50vh');

});