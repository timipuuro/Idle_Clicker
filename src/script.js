let coinCount = 0;
let coinPerClick = 1;
let coinPerSecond = 0;
let helperCount = 0;

document.getElementById('clickButton').addEventListener('click', () => {
    coinCount += coinPerClick;
    document.getElementById('coinCount').textContent = coinCount;
});

// Simulate earning coins per second
if (helperCount > 0) {
    for (let i = 0; i < helperCount; i++) {
setInterval(() => {
    coinCount += coinPerSecond;
    document.getElementById('coinCount').textContent = coinCount;
}, 1000);}}