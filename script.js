// ===== API Configuration =====
const API_BASE_URL = 'https://api.coingecko.com/api/v3';
const REFRESH_INTERVAL = 10000; // 10 seconds
const TOP_CRYPTOCURRENCIES = [
    'bitcoin',
    'ethereum',
    'cardano',
    'solana',
    'ripple',
    'polkadot',
    'dogecoin',
    'litecoin',
    'chainlink',
    'polygon',
    'avalanche-2',
    'near'
];

// ===== State Management =====
let cryptoData = [];
let filteredData = [];
let autoRefreshEnabled = true;
let refreshInterval = null;
let isLoading = false;
let chartInstance = null;
let selectedCoin = null;

// ===== DOM Elements =====
// Main containers
const cryptoContainer = document.getElementById('cryptoContainer');
const loadingContainer = document.getElementById('loadingContainer');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');
const noResults = document.getElementById('noResults');
const mainContent = document.querySelector('.main-content');

// Search
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');

// Tabs
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Modal
const coinDetailModal = document.getElementById('coinDetailModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const timeframeBtns = document.querySelectorAll('.timeframe-btn');
const priceChart = document.getElementById('priceChart');

// Bottom Navigation
const navBtns = document.querySelectorAll('.nav-btn');

// Detail modal elements
const detailIcon = document.querySelector('.detail-icon');
const detailCoinName = document.querySelector('.detail-coin-name');
const detailCoinSymbol = document.querySelector('.detail-coin-symbol');
const detailPrice = document.querySelector('.detail-price');
const detailChange = document.querySelector('.detail-change');
const detailMarketCap = document.querySelector('.detail-market-cap');
const detail24h = document.querySelector('.detail-24h');
const detailRank = document.querySelector('.detail-rank');

// ===== API Functions =====

/**
 * Fetch cryptocurrency data from CoinGecko API
 */
async function fetchCryptoData() {
    try {
        isLoading = true;
        showLoadingState();
        hideErrorMessage();

        const ids = TOP_CRYPTOCURRENCIES.join(',');
        const url = `${API_BASE_URL}/simple/price?ids=${ids}&vs_currencies=usd,inr&order=market_cap_desc&per_page=100&sparkline=false&price_change_percentage=24h&market_cap=true`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        
        // Transform API response to our format
        cryptoData = transformCryptoData(data);
        filteredData = [...cryptoData];

        renderCoinsList();
        hideLoadingState();
        isLoading = false;

    } catch (error) {
        console.error('Error fetching crypto data:', error);
        showErrorMessage('Failed to fetch cryptocurrency data. Please check your connection and try again.');
        hideLoadingState();
        isLoading = false;
    }
}

/**
 * Fetch historical price data for chart
 */
async function fetchHistoricalData(coinId, days) {
    try {
        const url = `${API_BASE_URL}/coins/${coinId}/market_chart?vs_currency=inr&days=${days}&interval=daily`;
        const response = await fetch(url);
        
        if (!response.ok) throw new Error('Failed to fetch chart data');
        
        const data = await response.json();
        return data.prices; // Returns array of [timestamp, price]
    } catch (error) {
        console.error('Error fetching historical data:', error);
        return null;
    }
}

/**
 * Transform CoinGecko API response into our data format
 */
function transformCryptoData(apiData) {
    return TOP_CRYPTOCURRENCIES
        .map((coinId, index) => {
            const coin = apiData[coinId];
            
            if (!coin) return null;

            return {
                id: coinId,
                rank: index + 1,
                name: formatCoinName(coinId),
                symbol: getCoinSymbol(coinId),
                priceUSD: coin.usd || 0,
                priceINR: coin.inr || 0,
                change24h: coin.inr_24h_change || coin.usd_24h_change || 0,
                marketCapUSD: coin.usd_market_cap || 0,
                marketCapINR: coin.inr_market_cap || 0
            };
        })
        .filter(coin => coin !== null);
}

/**
 * Format coin name from ID
 */
function formatCoinName(coinId) {
    const nameMap = {
        'bitcoin': 'Bitcoin',
        'ethereum': 'Ethereum',
        'cardano': 'Cardano',
        'solana': 'Solana',
        'ripple': 'Ripple',
        'polkadot': 'Polkadot',
        'dogecoin': 'Dogecoin',
        'litecoin': 'Litecoin',
        'chainlink': 'Chainlink',
        'polygon': 'Polygon',
        'avalanche-2': 'Avalanche',
        'near': 'NEAR Protocol'
    };
    return nameMap[coinId] || coinId;
}

/**
 * Get coin symbol from ID
 */
function getCoinSymbol(coinId) {
    const symbolMap = {
        'bitcoin': 'BTC',
        'ethereum': 'ETH',
        'cardano': 'ADA',
        'solana': 'SOL',
        'ripple': 'XRP',
        'polkadot': 'DOT',
        'dogecoin': 'DOGE',
        'litecoin': 'LTC',
        'chainlink': 'LINK',
        'polygon': 'MATIC',
        'avalanche-2': 'AVAX',
        'near': 'NEAR'
    };
    return symbolMap[coinId] || coinId.toUpperCase();
}

/**
 * Get emoji for cryptocurrency
 */
function getCoinEmoji(coinId) {
    const emojiMap = {
        'bitcoin': '₿',
        'ethereum': 'Ξ',
        'cardano': '₳',
        'solana': '◎',
        'ripple': '✕',
        'polkadot': '●',
        'dogecoin': '🐕',
        'litecoin': 'Ł',
        'chainlink': '🔗',
        'polygon': '■',
        'avalanche-2': '▲',
        'near': '◇'
    };
    return emojiMap[coinId] || '💰';
}

// ===== Rendering Functions =====

/**
 * Render coins list
 */
function renderCoinsList() {
    cryptoContainer.innerHTML = '';

    if (filteredData.length === 0) {
        noResults.style.display = 'block';
        return;
    }

    noResults.style.display = 'none';

    filteredData.forEach((crypto) => {
        const coinItem = createCoinItem(crypto);
        cryptoContainer.appendChild(coinItem);
    });
}

/**
 * Create a single coin list item
 */
function createCoinItem(crypto) {
    const item = document.createElement('div');
    item.className = 'coin-item';
    
    const isPositive = crypto.change24h >= 0;
    const changeClass = isPositive ? 'positive' : 'negative';
    const changePercentage = Math.abs(crypto.change24h).toFixed(2);

    item.innerHTML = `
        <div class="coin-icon">${getCoinEmoji(crypto.id)}</div>
        <div class="coin-details">
            <div class="coin-name">${crypto.name}</div>
            <div class="coin-symbol">${crypto.symbol}</div>
        </div>
        <div class="coin-stats">
            <div class="coin-price">₹${formatCurrency(crypto.priceINR)}</div>
            <div class="coin-change ${changeClass}">
                <i class="fas fa-arrow-${isPositive ? 'up' : 'down'}"></i>
                ${changePercentage}%
            </div>
        </div>
    `;

    item.addEventListener('click', () => openCoinDetail(crypto));

    return item;
}

/**
 * Open coin detail modal
 */
async function openCoinDetail(coin) {
    selectedCoin = coin;

    // Update header
    detailIcon.textContent = getCoinEmoji(coin.id);
    detailCoinName.textContent = coin.name;
    detailCoinSymbol.textContent = coin.symbol;

    // Update price section
    detailPrice.textContent = `₹${formatCurrency(coin.priceINR)}`;
    
    const isPositive = coin.change24h >= 0;
    detailChange.className = `detail-change ${isPositive ? 'positive' : 'negative'}`;
    detailChange.innerHTML = `
        <i class="fas fa-arrow-${isPositive ? 'up' : 'down'}"></i>
        ${Math.abs(coin.change24h).toFixed(2)}%
    `;

    // Update market data
    detailMarketCap.textContent = `₹${formatMarketCap(coin.marketCapINR)}`;
    detail24h.className = isPositive ? 'positive' : 'negative';
    detail24h.textContent = `${coin.change24h.toFixed(2)}%`;
    detailRank.textContent = `#${coin.rank}`;

    // Load and render chart
    const chartData = await fetchHistoricalData(coin.id, 1);
    if (chartData) {
        renderChart(chartData);
    }

    // Show modal
    coinDetailModal.classList.add('active');
}

/**
 * Render price chart
 */
function renderChart(priceData) {
    // Destroy existing chart
    if (chartInstance) {
        chartInstance.destroy();
    }

    // Prepare chart data
    const labels = priceData.map(([timestamp]) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });

    const prices = priceData.map(([, price]) => price);

    // Create new chart
    const ctx = priceChart.getContext('2d');
    
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Price (INR)',
                data: prices,
                borderColor: '#FF9500',
                backgroundColor: 'rgba(255, 149, 0, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 6,
                pointBackgroundColor: '#FF9500',
                pointBorderColor: '#FFFFFF',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#FFFFFF',
                    bodyColor: '#FF9500',
                    borderColor: '#FF9500',
                    borderWidth: 1,
                    padding: 12,
                    titleFont: { size: 12 },
                    bodyFont: { size: 14, weight: 'bold' },
                    callbacks: {
                        label: function(context) {
                            return '₹' + context.parsed.y.toLocaleString('en-IN', { maximumFractionDigits: 0 });
                        }
                    }
                }
            },
            scales: {
                y: {
                    display: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#A3A3A3',
                        callback: function(value) {
                            return '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 0 });
                        }
                    }
                },
                x: {
                    display: true,
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        color: '#A3A3A3',
                        maxRotation: 0
                    }
                }
            }
        }
    });
}

/**
 * Close coin detail modal
 */
function closeCoinDetail() {
    coinDetailModal.classList.remove('active');
    if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
    }
}

// ===== Search & Filter Functions =====

/**
 * Filter cryptocurrencies based on search input
 */
function filterCryptos(searchTerm) {
    const term = searchTerm.toLowerCase().trim();

    if (!term) {
        filteredData = [...cryptoData];
        clearBtn.style.display = 'none';
    } else {
        filteredData = cryptoData.filter(crypto => {
            return crypto.name.toLowerCase().includes(term) ||
                   crypto.symbol.toLowerCase().includes(term) ||
                   crypto.id.toLowerCase().includes(term);
        });
        clearBtn.style.display = 'block';
    }

    renderCoinsList();
}

/**
 * Clear search input
 */
function clearSearch() {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    filteredData = [...cryptoData];
    renderCoinsList();
    searchInput.focus();
}

// ===== UI Helper Functions =====

/**
 * Format currency value
 */
function formatCurrency(value) {
    if (value >= 1) {
        return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    } else if (value > 0) {
        return value.toLocaleString('en-IN', { maximumFractionDigits: 8 });
    }
    return '0';
}

/**
 * Format market cap value
 */
function formatMarketCap(value) {
    if (value >= 1e12) {
        return (value / 1e12).toFixed(2) + 'T';
    } else if (value >= 1e9) {
        return (value / 1e9).toFixed(2) + 'B';
    } else if (value >= 1e6) {
        return (value / 1e6).toFixed(2) + 'M';
    }
    return value.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/**
 * Show loading state
 */
function showLoadingState() {
    loadingContainer.style.display = 'flex';
    loadingContainer.style.flexDirection = 'column';
    cryptoContainer.style.display = 'none';
}

/**
 * Hide loading state
 */
function hideLoadingState() {
    loadingContainer.style.display = 'none';
    cryptoContainer.style.display = 'flex';
    cryptoContainer.style.flexDirection = 'column';
}

/**
 * Show error message
 */
function showErrorMessage(message) {
    errorContainer.style.display = 'flex';
    errorMessage.textContent = message;
}

/**
 * Hide error message
 */
function hideErrorMessage() {
    errorContainer.style.display = 'none';
}

// ===== Tab Functions =====

/**
 * Switch tab
 */
function switchTab(tabName) {
    // Update tab buttons
    tabBtns.forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Update tab contents
    tabContents.forEach(content => {
        if (content.id === tabName + 'Tab') {
            content.classList.add('active');
        } else {
            content.classList.remove('active');
        }
    });
}

// ===== Bottom Navigation Functions =====

/**
 * Switch bottom nav section
 */
function switchNavSection(navName) {
    navBtns.forEach(btn => {
        if (btn.dataset.nav === navName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // For now, just update active state. Can be extended for future functionality
    console.log('Navigated to:', navName);
}

// ===== Event Listeners =====

// Search
searchInput.addEventListener('input', (e) => {
    filterCryptos(e.target.value);
});

clearBtn.addEventListener('click', clearSearch);

// Tabs
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
    });
});

// Modal
closeModalBtn.addEventListener('click', closeCoinDetail);

coinDetailModal.addEventListener('click', (e) => {
    if (e.target === coinDetailModal) {
        closeCoinDetail();
    }
});

// Timeframes (chart data fetching)
timeframeBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
        if (!selectedCoin) return;

        // Update active button
        timeframeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Map timeframe to days
        const timeframeMap = {
            '24h': 1,
            '1w': 7,
            '1m': 30,
            '1y': 365,
            'all': 'max'
        };

        const days = timeframeMap[btn.dataset.timeframe];
        const chartData = await fetchHistoricalData(selectedCoin.id, days);
        
        if (chartData) {
            renderChart(chartData);
        }
    });
});

// Bottom Navigation
navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        switchNavSection(btn.dataset.nav);
    });
});

// Auto-refresh toggle with keyboard shortcut
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeCoinDetail();
    }
});

// ===== Initialization =====

/**
 * Initialize the crypto tracker
 */
async function initialize() {
    console.log('🚀 Initializing Enhanced Crypto Price Tracker...');
    
    // Fetch initial data
    await fetchCryptoData();
    
    // Auto-refresh every 10 seconds
    if (autoRefreshEnabled) {
        refreshInterval = setInterval(() => {
            if (!isLoading) {
                fetchCryptoData();
            }
        }, REFRESH_INTERVAL);
    }
    
    console.log('✅ Crypto Tracker Ready!');
}

// Start the tracker when DOM is loaded
document.addEventListener('DOMContentLoaded', initialize);

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (refreshInterval) clearInterval(refreshInterval);
    if (chartInstance) chartInstance.destroy();
});

