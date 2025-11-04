const map = L.map('map').setView([52.237, 21.017], 13);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

let locationMarker = null;

function showNotification(title, body) {
    if (!("Notification" in window)) {
        alert(`${title}: ${body}`);
        return;
    }

    if (Notification.permission === "granted") {
        new Notification(title, { body: body });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
            if (permission === "granted") {
                new Notification(title, { body: body });
            }
        });
    }
}

function getCurrentLocation() {
    if (!navigator.geolocation) {
        showNotification("Błąd", "Geolokalizacja nie jest wspierana przez Twoją przeglądarkę.");
        return;
    }

    showNotification("Szukanie lokalizacji", "Trwa pobieranie Twojej lokalizacji...");

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            map.setView([lat, lng], 15);
            showNotification("Lokalizacja pobrana", `Twoja lokalizacja: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        },
        (error) => {
            let errorMessage = "Nie udało się pobrać lokalizacji.";
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = "Użytkownik odmówił dostępu do lokalizacji.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = "Informacje o lokalizacji są niedostępne.";
                    break;
                case error.TIMEOUT:
                    errorMessage = "Przekroczono czas oczekiwania na lokalizację.";
                    break;
            }
            showNotification("Błąd", errorMessage);
        }
    );
}

function createTargetBoard() {
    const targetContainer = document.querySelector('.div-second');
    targetContainer.innerHTML = '';
    
    const cols = 8;
    const rows = 2;
    const totalSlots = cols * rows;
    
    const targetGrid = document.createElement('div');
    targetGrid.className = 'target-grid';
    targetGrid.style.display = 'grid';
    targetGrid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    targetGrid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    targetGrid.style.width = '100%';
    targetGrid.style.height = '100%';
    targetGrid.style.gap = '0';
    targetGrid.style.boxSizing = 'border-box';
    
    for (let i = 0; i < totalSlots; i++) {
        const slot = document.createElement('div');
        slot.className = 'puzzle-slot';
        slot.dataset.slotIndex = i;
        
        slot.addEventListener('dragover', handleDragOver);
        slot.addEventListener('drop', handleDrop);
        slot.addEventListener('dragleave', handleDragLeave);
        
        targetGrid.appendChild(slot);
    }
    
    targetContainer.appendChild(targetGrid);
}

function createPuzzle(canvasElement) {
    const puzzleContainer = document.querySelector('.div-third');
    puzzleContainer.innerHTML = '';
    
    const cols = 8;
    const rows = 2;
    const totalPieces = cols * rows;
    
    const pieceWidth = canvasElement.width / cols;
    const pieceHeight = canvasElement.height / rows;
    
    const pieceAspectRatio = pieceWidth / pieceHeight;
    
    const pieces = Array.from({ length: totalPieces }, (_, i) => i);
    for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    
    createTargetBoard();
    
    const puzzleGrid = document.createElement('div');
    puzzleGrid.className = 'puzzle-grid';
    puzzleGrid.style.display = 'grid';
    puzzleGrid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    puzzleGrid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    puzzleGrid.style.width = '100%';
    puzzleGrid.style.height = '100%';
    puzzleGrid.style.gap = '0';
    puzzleGrid.style.boxSizing = 'border-box';
    
    for (let i = 0; i < totalPieces; i++) {
        const originalIndex = pieces[i];
        const col = originalIndex % cols;
        const row = Math.floor(originalIndex / cols);
        
        const wrapper = document.createElement('div');
        wrapper.className = 'puzzle-piece-wrapper';
        wrapper.draggable = true;
        wrapper.dataset.pieceIndex = originalIndex;
        
        wrapper.addEventListener('dragstart', handleDragStart);
        wrapper.addEventListener('dragend', handleDragEnd);
        
        const pieceCanvas = document.createElement('canvas');
        pieceCanvas.className = 'puzzle-piece';
        pieceCanvas.width = pieceWidth;
        pieceCanvas.height = pieceHeight;
        
        const pieceCtx = pieceCanvas.getContext('2d');
        pieceCtx.drawImage(
            canvasElement,
            col * pieceWidth, row * pieceHeight,
            pieceWidth, pieceHeight,
            0, 0,
            pieceWidth, pieceHeight
        );
        
        wrapper.appendChild(pieceCanvas);
        puzzleGrid.appendChild(wrapper);
    }
    
    console.log(`Utworzono ${totalPieces} kafelków (${cols} kolumn × ${rows} wierszy)`);
    console.log(`Proporcje kafelka: ${pieceAspectRatio.toFixed(2)}`);
    console.log(`Rozmiar kafelka: ${pieceWidth.toFixed(0)}x${pieceHeight.toFixed(0)}px`);
    puzzleContainer.appendChild(puzzleGrid);
}

let draggedElement = null;

function handleDragStart(e) {
    draggedElement = this;
    this.style.opacity = '0.5';
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    this.style.opacity = '1';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    this.classList.add('drag-over');
    return false;
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    
    this.classList.remove('drag-over');
    
    if (draggedElement) {
        const existingPiece = this.querySelector('.puzzle-piece-wrapper');
        
        if (existingPiece) {
            const draggedParent = draggedElement.parentNode;
            draggedParent.appendChild(existingPiece);
        }
        
        this.appendChild(draggedElement);
        
        checkIfSolved();
    }
    
    return false;
}

function checkIfSolved() {
    const targetGrid = document.querySelector('.target-grid');
    if (!targetGrid) return;
    
    const slots = targetGrid.querySelectorAll('.puzzle-slot');
    let allCorrect = true;
    let allFilled = true;
    
    slots.forEach((slot, index) => {
        const piece = slot.querySelector('.puzzle-piece-wrapper');
        
        if (!piece) {
            allFilled = false;
            allCorrect = false;
        } else {
            const pieceIndex = parseInt(piece.dataset.pieceIndex);
            const slotIndex = parseInt(slot.dataset.slotIndex);
            
            if (pieceIndex !== slotIndex) {
                allCorrect = false;
            }
        }
    });
    
    if (allFilled && allCorrect) {
        console.log('🎉 GRATULACJE! Wszystkie puzzle w divie 2 zostały PRAWIDŁOWO ułożone! 🎉');
        
        if (!("Notification" in window)) {
            alert("Gratulacje! Wszystkie puzzle zostały prawidłowo ułożone!");
        } else if (Notification.permission === "granted") {
            new Notification('🎉 Gratulacje!', {
                body: 'Wszystkie puzzle zostały prawidłowo ułożone!',
                icon: 'https://cdn-icons-png.flaticon.com/512/5610/5610944.png'
            });
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then((permission) => {
                if (permission === "granted") {
                    new Notification('🎉 Gratulacje!', {
                        body: 'Wszystkie puzzle zostały prawidłowo ułożone!',
                        icon: 'https://cdn-icons-png.flaticon.com/512/5610/5610944.png'
                    });
                } else {
                    alert("Gratulacje! Wszystkie puzzle zostały prawidłowo ułożone!");
                }
            });
        } else {
            alert("Gratulacje! Wszystkie puzzle zostały prawidłowo ułożone!");
        }
        
        const targetGrid = document.querySelector('.target-grid');
        if (targetGrid) {
            targetGrid.style.border = '5px solid #4CAF50';
            targetGrid.style.boxShadow = '0 0 20px #4CAF50';
            setTimeout(() => {
                targetGrid.style.border = '';
                targetGrid.style.boxShadow = '';
            }, 3000);
        }
    }
}

function resetGame() {
    const targetGrid = document.querySelector('.target-grid');
    if (targetGrid) {
        targetGrid.remove();
    }
    
    const puzzleGrid = document.querySelector('.puzzle-grid');
    if (puzzleGrid) {
        puzzleGrid.remove();
    }
    
    console.log('Gra zresetowana - przygotowanie do nowych puzzli');
}

function saveMapToCanvas() {
    const mapContainer = document.getElementById('map');
    const canvas = document.getElementById('mapCanvas');
    
    if (!mapContainer || !canvas) {
        showNotification("Błąd", "Nie znaleziono elementów mapy lub canvas.");
        return;
    }

    resetGame();
    
    showNotification("Eksportowanie", "Trwa eksportowanie mapy do canvas...");

    html2canvas(mapContainer, {
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        scale: 1,
        logging: false,
        width: mapContainer.offsetWidth,
        height: mapContainer.offsetHeight
    }).then((canvasElement) => {
        const ctx = canvas.getContext('2d');
        const maxWidth = canvas.parentElement.offsetWidth - 20;
        const maxHeight = canvas.parentElement.offsetHeight - 20;
        
        const scale = Math.min(
            maxWidth / canvasElement.width,
            maxHeight / canvasElement.height
        );
        
        canvas.width = canvasElement.width * scale;
        canvas.height = canvasElement.height * scale;
        
        ctx.drawImage(canvasElement, 0, 0, canvas.width, canvas.height);
        
        createPuzzle(canvasElement);
        
        showNotification("Sukces", "Mapa została zapisana i podzielona na puzzle.");
    }).catch((error) => {
        console.error("Błąd podczas eksportowania mapy:", error);
        showNotification("Błąd", "Nie udało się wyeksportować mapy do canvas.");
    });
}

document.getElementById('getLocationBtn').addEventListener('click', getCurrentLocation);

const getMapBtn = document.querySelector('.buttons button:nth-child(2)');
if (getMapBtn) {
    getMapBtn.addEventListener('click', saveMapToCanvas);
}

if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

