// COMPLETE FIXED Advanced Heat Pump Control System
class AdvancedHeatPumpDashboard {
    constructor() {
        this.state = {
            currentData: {
                timestamp: new Date(),
                // Environmental parameters
                outdoor_temperature: 52.1,
                outdoor_humidity: 65.2,
                atmospheric_pressure: 1013.25,
                wind_speed: 8.5,
                solar_irradiance: 450,

                // System parameters
                supply_temperature: 99.2,
                return_temperature: 86.8,
                indoor_temperature: 72.0,
                indoor_humidity: 45.3,
                refrigerant_temp_high: 109.2,
                refrigerant_temp_low: 42.1,
                high_pressure: 216.8,
                low_pressure: 61.1,
                compressor_speed: 36.6,
                flow_rate: 18.7,
                power_consumption: 1904,
                capacity: 21750,
                cop: 3.89,
                efficiency: 78.5,
                load_factor: 0.25,
                mode: "heating",
                fault_status: "normal",
                energy_consumed: 1.904,

                // Control parameters
                target_temperature: 72.0,
                extremum_seeking_active: true,
                sinwave_amplitude: 2.0,
                sinwave_frequency: 0.1,
                sinwave_phase: 0,
                pressure_cutoff_active: false
            },
            controlMode: 'extremum_seeking',
            isOptimizing: false,
            isPeakHours: false,
            historicalData: [],
            peakHourData: [],
            normalHourData: [],
            yesterdayData: [],
            faultLog: [],
            alerts: [],
            settings: {
                lowCopThreshold: 2.0,
                highPowerThreshold: 10,
                highPressureThreshold: 400,
                pressureCutoffThreshold: 450,
                targetCOP: 4.2,
                updateInterval: 5,
                electricityRate: 6.5,
                peakElectricityRate: 12.5,
                usdToInrRate: 83.25,
                peakHourStart: 18,
                peakHourEnd: 23,
                extremumSeekingGain: 0.1,
                perturbationAmplitude: 0.5,
                perturbationFrequency: 0.05,
                maxWindSpeed: 50,
                minAtmosphericPressure: 980,
                maxHumidity: 95
            },
            extremumSeeking: {
                previousCOP: 0,
                currentPerturbation: 0,
                integrator: 0,
                searchDirection: 1,
                convergenceCount: 0
            }
        };

        this.charts = {};
        this.updateInterval = null;
        this.chartInitialized = false;
        this.extremumSeekingInterval = null;

        this.init();
    }

    async init() {
        console.log('Initializing Advanced Heat Pump Dashboard...');

        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not loaded!');
            this.showNotification('Chart.js failed to load. Please check internet connection.', 'error');
            return;
        }

        console.log('Chart.js version:', Chart.version);

        this.setupEventListeners();

        setTimeout(() => {
            this.initializeCharts();
            this.startDataSimulation();
            this.startExtremumSeekingControl();
            this.populateFaultLog();
            this.populateYesterdayData();
            this.showNotification('Advanced system initialized successfully', 'success');
        }, 500);
    }

    // Currency and cost calculations
    calculateEnergyCost(kwhUsed) {
        const rate = this.getCurrentElectricityRate();
        return kwhUsed * rate;
    }

    formatRupees(amount) {
        return `₹${Math.round(amount).toLocaleString('en-IN')}`;
    }

    getCurrentElectricityRate() {
        return this.isPeakTime() ? 
               this.state.settings.peakElectricityRate : 
               this.state.settings.electricityRate;
    }

    isPeakTime() {
        const currentHour = new Date().getHours();
        const isWeekend = [0, 6].includes(new Date().getDay());

        if (isWeekend) {
            return currentHour >= 19 && currentHour <= 22;
        } else {
            return currentHour >= this.state.settings.peakHourStart && 
                   currentHour <= this.state.settings.peakHourEnd;
        }
    }

    // Environmental data simulation
    simulateEnvironmentalData() {
        const currentHour = new Date().getHours();
        const data = this.state.currentData;

        // Realistic temperature variation
        const baseTemp = 75 + 20 * Math.cos(2 * Math.PI * (currentHour - 14) / 24);
        data.outdoor_temperature = baseTemp + (Math.random() - 0.5) * 4;

        // Humidity varies inversely with temperature
        data.outdoor_humidity = Math.max(30, Math.min(95, 85 - (data.outdoor_temperature - 60) * 0.8 + (Math.random() - 0.5) * 10));

        // Atmospheric pressure variations
        data.atmospheric_pressure += (Math.random() - 0.5) * 2;
        data.atmospheric_pressure = Math.max(980, Math.min(1040, data.atmospheric_pressure));

        // Wind speed variations
        data.wind_speed = Math.max(0, data.wind_speed + (Math.random() - 0.5) * 3);

        // Solar irradiance (daylight hours)
        if (currentHour >= 6 && currentHour <= 18) {
            const solarPeak = Math.sin(Math.PI * (currentHour - 6) / 12);
            data.solar_irradiance = 800 * solarPeak + (Math.random() - 0.5) * 100;
        } else {
            data.solar_irradiance = 0;
        }

        // Indoor conditions
        data.indoor_temperature += (data.outdoor_temperature - data.target_temperature) * 0.01;
        data.indoor_humidity = Math.max(35, Math.min(65, 50 + (Math.random() - 0.5) * 10));
    }

    // Enhanced COP and efficiency calculations
    calculateAdvancedPerformance() {
        const data = this.state.currentData;

        // Environmental factors
        const humidityFactor = 1 - Math.abs(data.outdoor_humidity - 50) / 200;
        const pressureFactor = data.atmospheric_pressure / 1013.25;
        const windFactor = Math.min(1.2, 1 + data.wind_speed / 100);
        const solarFactor = 1 + data.solar_irradiance / 2000;

        const environmentalFactor = humidityFactor * pressureFactor * windFactor * solarFactor;

        // Base COP calculation
        const speedFactor = data.compressor_speed / 100;
        const tempDiff = Math.abs(data.outdoor_temperature - data.supply_temperature);

        if (data.mode === 'heating') {
            data.cop = Math.max(1.5, Math.min(6.0, 
                (4.0 - (tempDiff / 50) + (speedFactor * 0.5)) * environmentalFactor));
        } else {
            data.cop = Math.max(2.0, Math.min(12.0, 
                (8.0 - (tempDiff / 30) + (speedFactor * 0.3)) * environmentalFactor));
        }

        // Enhanced efficiency calculation
        const theoreticalCOP = data.mode === 'heating' ? 
            (data.supply_temperature + 460) / (data.supply_temperature - data.outdoor_temperature) :
            (data.outdoor_temperature + 460) / (data.outdoor_temperature - data.supply_temperature);

        data.efficiency = Math.max(30, Math.min(85, (data.cop / theoreticalCOP) * 100));

        // Update other parameters
        data.load_factor = speedFactor * (0.3 + 0.7 * (tempDiff / 40));
        data.capacity = (data.mode === 'heating' ? 87000 : 84000) * data.load_factor;
        data.power_consumption = data.capacity / data.cop * 3.412;
        data.energy_consumed = data.power_consumption / 1000;

        // Pressure calculations
        data.high_pressure = (200 + data.load_factor * 150 + (data.outdoor_temperature - 70) * 2) * pressureFactor;
        data.low_pressure = (50 + data.load_factor * 30 + (data.outdoor_temperature - 70) * 0.5) * pressureFactor;

        // Temperature calculations
        if (data.mode === 'heating') {
            data.return_temperature = data.supply_temperature - 15 - data.load_factor * 5;
        } else {
            data.return_temperature = data.supply_temperature + 10 + data.load_factor * 5;
        }
    }

    // Extremum Seeking Control
    startExtremumSeekingControl() {
        this.extremumSeekingInterval = setInterval(() => {
            this.executeExtremumSeeking();
        }, 2000);
    }

    executeExtremumSeeking() {
        if (this.state.controlMode !== 'extremum_seeking' || !this.state.currentData.extremum_seeking_active) {
            return;
        }

        const data = this.state.currentData;
        const es = this.state.extremumSeeking;
        const settings = this.state.settings;

        const currentCOP = data.cop;
        const time = Date.now() / 1000;
        const perturbation = settings.perturbationAmplitude * 
                           Math.sin(2 * Math.PI * settings.perturbationFrequency * time);

        data.sinwave_phase = 2 * Math.PI * settings.perturbationFrequency * time;
        data.sinwave_amplitude = Math.abs(data.target_temperature - data.indoor_temperature) * 0.5;

        // Temperature control with sinwave modulation
        const tempError = Math.abs(data.target_temperature - data.indoor_temperature);
        if (tempError > 0.5) {
            const sinwaveModulation = data.sinwave_amplitude * Math.sin(data.sinwave_phase);
            data.supply_temperature += sinwaveModulation * 0.1;
        }

        // Extremum seeking logic
        if (es.previousCOP > 0) {
            const copGradient = currentCOP - es.previousCOP;

            if (Math.abs(copGradient) > 0.01) {
                es.searchDirection = Math.sign(copGradient * es.currentPerturbation);
                es.convergenceCount = 0;
            } else {
                es.convergenceCount++;
            }

            es.integrator += settings.extremumSeekingGain * es.searchDirection;
            es.integrator = Math.max(-10, Math.min(10, es.integrator));

            const speedAdjustment = es.integrator + perturbation;
            data.compressor_speed = Math.max(20, Math.min(100, 
                data.compressor_speed + speedAdjustment * 0.5));
        }

        es.previousCOP = currentCOP;
        es.currentPerturbation = perturbation;

        // Pressure cutoff safety
        if (data.high_pressure > settings.pressureCutoffThreshold) {
            data.pressure_cutoff_active = true;
            data.compressor_speed *= 0.8;
            this.showNotification('Pressure cutoff activated', 'warning');
        } else {
            data.pressure_cutoff_active = false;
        }
    }

    // Data categorization
    categorizeData() {
        const data = {...this.state.currentData};
        const currentRate = this.getCurrentElectricityRate();
        data.electricity_rate = currentRate;
        data.operating_cost = data.energy_consumed * currentRate;

        if (this.isPeakTime()) {
            this.state.isPeakHours = true;
            this.state.peakHourData.push(data);
            if (this.state.peakHourData.length > 100) {
                this.state.peakHourData.shift();
            }
        } else {
            this.state.isPeakHours = false;
            this.state.normalHourData.push(data);
            if (this.state.normalHourData.length > 100) {
                this.state.normalHourData.shift();
            }
        }

        this.state.historicalData.push(data);
        if (this.state.historicalData.length > 200) {
            this.state.historicalData.shift();
        }
    }

    // Enhanced data simulation
    simulateRealTimeData() {
        this.simulateEnvironmentalData();
        this.calculateAdvancedPerformance();
        this.categorizeData();

        const data = this.state.currentData;

        // Mode switching
        if (data.outdoor_temperature > 75 && data.mode === 'heating') {
            data.mode = 'cooling';
            this.showNotification('System switched to cooling mode', 'info');
        } else if (data.outdoor_temperature < 68 && data.mode === 'cooling') {
            data.mode = 'heating';
            this.showNotification('System switched to heating mode', 'info');
        }

        data.timestamp = new Date();
    }

    // Setup event listeners
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav__tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Control mode toggle
        const controlMode = document.getElementById('controlMode');
        if (controlMode) {
            controlMode.addEventListener('change', (e) => {
                this.setControlMode(e.target.value);
            });
        }

        // Control sliders
        this.setupSliderListeners();

        // Control buttons
        this.setupButtonListeners();
    }

    setupSliderListeners() {
        const sliders = [
            { id: 'targetTemperature', display: 'targetTempValue', unit: '°F', method: 'updateTargetTemperature' },
            { id: 'compressorSpeed', display: 'compressorSpeedValue', unit: '%', method: 'updateCompressorSpeed' },
            { id: 'sinwaveAmplitude', display: 'sinwaveAmplitudeValue', unit: '', method: 'updateSinwaveAmplitude' },
            { id: 'perturbationFreq', display: 'perturbationFreqValue', unit: ' Hz', method: 'updatePerturbationFreq' }
        ];

        sliders.forEach(slider => {
            const element = document.getElementById(slider.id);
            const display = document.getElementById(slider.display);

            if (element && display) {
                element.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    display.textContent = value + slider.unit;

                    if (this.state.controlMode === 'manual' || this.state.controlMode === 'extremum_seeking') {
                        if (this[slider.method]) {
                            this[slider.method](value);
                        }
                    }
                });
            }
        });
    }

    setupButtonListeners() {
        const buttons = [
            { id: 'enableExtremumSeeking', method: 'enableExtremumSeeking' },
            { id: 'resetControl', method: 'resetControl' },
            { id: 'forceOptimization', method: 'forceOptimization' }
        ];

        buttons.forEach(button => {
            const element = document.getElementById(button.id);
            if (element && this[button.method]) {
                element.addEventListener('click', () => this[button.method]());
            }
        });
    }

    // Control methods
    updateTargetTemperature(temp) {
        this.state.currentData.target_temperature = temp;
        this.recalculateSystemParameters();
    }

    updateCompressorSpeed(speed) {
        this.state.currentData.compressor_speed = speed;
        this.recalculateSystemParameters();
    }

    updateSinwaveAmplitude(amplitude) {
        this.state.currentData.sinwave_amplitude = amplitude;
    }

    updatePerturbationFreq(freq) {
        this.state.settings.perturbationFrequency = freq;
    }

    enableExtremumSeeking() {
        this.state.currentData.extremum_seeking_active = !this.state.currentData.extremum_seeking_active;
        const status = this.state.currentData.extremum_seeking_active ? 'enabled' : 'disabled';
        this.showNotification(`Extremum seeking ${status}`, 'info');
    }

    resetControl() {
        this.state.currentData.compressor_speed = 60;
        this.state.currentData.target_temperature = 72;
        this.state.extremumSeeking.integrator = 0;
        this.state.extremumSeeking.convergenceCount = 0;
        this.showNotification('Control parameters reset', 'info');
    }

    forceOptimization() {
        this.state.extremumSeeking.convergenceCount = 0;
        this.showNotification('Forced optimization initiated', 'info');
    }

    recalculateSystemParameters() {
        this.calculateAdvancedPerformance();
    }

    setControlMode(mode) {
        this.state.controlMode = mode;
        this.showNotification(`Control mode set to ${mode}`, 'info');
    }

    switchTab(tabName) {
        document.querySelectorAll('.nav__tab').forEach(tab => {
            tab.classList.remove('nav__tab--active');
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('tab-content--active');
        });

        const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
        const activeContent = document.getElementById(`${tabName}-tab`);

        if (activeTab) activeTab.classList.add('nav__tab--active');
        if (activeContent) activeContent.classList.add('tab-content--active');
    }

    // Enhanced chart initialization
    initializeCharts() {
        console.log('Initializing charts...');

        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not available');
            return;
        }

        Chart.defaults.color = '#d1d5db';
        Chart.defaults.borderColor = '#374151';

        this.initRealTimeChart();
        this.initEnvironmentalChart();
        this.initComparisonChart();
        this.initCOPChart();
        this.initPowerChart();

        this.chartInitialized = true;
        console.log('Charts initialized successfully');
    }

    initRealTimeChart() {
        const realTimeCtx = document.getElementById('realTimeChart');
        if (!realTimeCtx) {
            console.warn('Real-time chart canvas not found');
            return;
        }

        try {
            this.charts.realTime = new Chart(realTimeCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'COP',
                        data: [],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }, {
                        label: 'Efficiency %',
                        data: [],
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        yAxisID: 'y1'
                    }, {
                        label: 'Power (kW)',
                        data: [],
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        yAxisID: 'y2'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: { color: '#d1d5db' }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af', maxTicksLimit: 8 }
                        },
                        y: {
                            title: { display: true, text: 'COP', color: '#d1d5db' },
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' },
                            min: 0, max: 8
                        },
                        y1: {
                            type: 'linear',
                            display: true,
                            position: 'right',
                            title: { display: true, text: 'Efficiency %', color: '#d1d5db' },
                            grid: { drawOnChartArea: false },
                            ticks: { color: '#9ca3af' },
                            min: 0, max: 100
                        },
                        y2: {
                            type: 'linear',
                            display: false,
                            min: 0, max: 10
                        }
                    }
                }
            });
            console.log('Real-time chart created successfully');
        } catch (error) {
            console.error('Error creating real-time chart:', error);
        }
    }

    initEnvironmentalChart() {
        const envCtx = document.getElementById('environmentalChart');
        if (!envCtx) return;

        try {
            this.charts.environmental = new Chart(envCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Temperature (°F)',
                        data: [],
                        borderColor: '#ff6b6b',
                        backgroundColor: 'rgba(255, 107, 107, 0.1)',
                        borderWidth: 2,
                        fill: false
                    }, {
                        label: 'Humidity (%)',
                        data: [],
                        borderColor: '#4ecdc4',
                        backgroundColor: 'rgba(78, 205, 196, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        yAxisID: 'y1'
                    }, {
                        label: 'Pressure (hPa - 1000)',
                        data: [],
                        borderColor: '#45b7d1',
                        backgroundColor: 'rgba(69, 183, 209, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        yAxisID: 'y2'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: '#d1d5db' } }
                    },
                    scales: {
                        x: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af', maxTicksLimit: 8 }
                        },
                        y: {
                            title: { display: true, text: 'Temperature (°F)', color: '#d1d5db' },
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' }
                        },
                        y1: {
                            type: 'linear',
                            display: true,
                            position: 'right',
                            title: { display: true, text: 'Humidity (%)', color: '#d1d5db' },
                            grid: { drawOnChartArea: false },
                            ticks: { color: '#9ca3af' },
                            min: 0, max: 100
                        },
                        y2: {
                            type: 'linear',
                            display: false
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error creating environmental chart:', error);
        }
    }

    initComparisonChart() {
        const compCtx = document.getElementById('comparisonChart');
        if (!compCtx) return;

        try {
            this.charts.comparison = new Chart(compCtx, {
                type: 'bar',
                data: {
                    labels: ['COP', 'Efficiency %', 'Power (kW)', 'Cost (₹/hr)'],
                    datasets: [{
                        label: 'Current Period',
                        data: [0, 0, 0, 0],
                        backgroundColor: 'rgba(37, 99, 235, 0.6)',
                        borderColor: '#2563eb',
                        borderWidth: 1
                    }, {
                        label: 'Previous Period',
                        data: [0, 0, 0, 0],
                        backgroundColor: 'rgba(156, 163, 175, 0.6)',
                        borderColor: '#9ca3af',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: '#d1d5db' } }
                    },
                    scales: {
                        x: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' }
                        },
                        y: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' }
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error creating comparison chart:', error);
        }
    }

    initCOPChart() {
        const copCtx = document.getElementById('copOptimizationChart');
        if (!copCtx) return;

        try {
            this.charts.copOptimization = new Chart(copCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'COP Trend',
                        data: [],
                        borderColor: '#2563eb',
                        backgroundColor: 'rgba(37, 99, 235, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: '#d1d5db' } }
                    },
                    scales: {
                        x: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af', maxTicksLimit: 6 }
                        },
                        y: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' },
                            min: 0, max: 6
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error creating COP chart:', error);
        }
    }

    initPowerChart() {
        const powerCtx = document.getElementById('efficiencyPredictionChart');
        if (!powerCtx) return;

        try {
            this.charts.efficiencyPrediction = new Chart(powerCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Efficiency Prediction %',
                        data: [],
                        backgroundColor: 'rgba(16, 185, 129, 0.6)',
                        borderColor: '#10b981',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: '#d1d5db' } }
                    },
                    scales: {
                        x: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af', maxTicksLimit: 6 }
                        },
                        y: {
                            grid: { color: '#374151' },
                            ticks: { color: '#9ca3af' },
                            min: 0, max: 100
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error creating efficiency prediction chart:', error);
        }
    }

    // Enhanced chart updates
    updateCharts() {
        if (!this.chartInitialized) return;

        const data = this.state.currentData;
        const timeLabel = data.timestamp.toLocaleTimeString();

        try {
            // Update real-time chart
            if (this.charts.realTime && this.charts.realTime.data) {
                const chart = this.charts.realTime;
                chart.data.labels.push(timeLabel);
                chart.data.datasets[0].data.push(data.cop);
                chart.data.datasets[1].data.push(data.efficiency);
                chart.data.datasets[2].data.push(data.power_consumption / 1000);

                if (chart.data.labels.length > 15) {
                    chart.data.labels.shift();
                    chart.data.datasets.forEach(dataset => dataset.data.shift());
                }
                chart.update('none');
            }

            // Update environmental chart
            if (this.charts.environmental && this.charts.environmental.data) {
                const chart = this.charts.environmental;
                chart.data.labels.push(timeLabel);
                chart.data.datasets[0].data.push(data.outdoor_temperature);
                chart.data.datasets[1].data.push(data.outdoor_humidity);
                chart.data.datasets[2].data.push(data.atmospheric_pressure - 1000);

                if (chart.data.labels.length > 12) {
                    chart.data.labels.shift();
                    chart.data.datasets.forEach(dataset => dataset.data.shift());
                }
                chart.update('none');
            }

            // Update COP optimization chart
            if (this.charts.copOptimization && this.charts.copOptimization.data) {
                const chart = this.charts.copOptimization;
                chart.data.labels.push(timeLabel);
                chart.data.datasets[0].data.push(data.cop);

                if (chart.data.labels.length > 10) {
                    chart.data.labels.shift();
                    chart.data.datasets[0].data.shift();
                }
                chart.update('none');
            }

            // Update efficiency prediction chart
            if (this.charts.efficiencyPrediction && this.charts.efficiencyPrediction.data) {
                const chart = this.charts.efficiencyPrediction;
                chart.data.labels.push(timeLabel);
                chart.data.datasets[0].data.push(data.efficiency);

                if (chart.data.labels.length > 8) {
                    chart.data.labels.shift();
                    chart.data.datasets[0].data.shift();
                }
                chart.update('none');
            }

        } catch (error) {
            console.error('Error updating charts:', error);
        }
    }

    // Generate dynamic comparison charts
    generateDynamicCharts() {
        if (!this.chartInitialized) return;

        if (this.isPeakTime()) {
            this.generatePeakTimeComparison();
        } else {
            this.generateDayComparison();
        }
    }

    generatePeakTimeComparison() {
        const peakData = this.state.peakHourData.slice(-20);
        const normalData = this.state.normalHourData.slice(-20);

        if (peakData.length === 0 || normalData.length === 0) return;

        const peakAvg = this.calculateAverages(peakData);
        const normalAvg = this.calculateAverages(normalData);

        if (this.charts.comparison) {
            this.charts.comparison.data.datasets[0].label = 'Peak Hours';
            this.charts.comparison.data.datasets[0].data = [
                parseFloat(peakAvg.cop), 
                parseFloat(peakAvg.efficiency), 
                parseFloat(peakAvg.power), 
                parseFloat(peakAvg.cost)
            ];
            this.charts.comparison.data.datasets[0].backgroundColor = 'rgba(239, 68, 68, 0.6)';

            this.charts.comparison.data.datasets[1].label = 'Normal Hours';
            this.charts.comparison.data.datasets[1].data = [
                parseFloat(normalAvg.cop), 
                parseFloat(normalAvg.efficiency), 
                parseFloat(normalAvg.power), 
                parseFloat(normalAvg.cost)
            ];
            this.charts.comparison.data.datasets[1].backgroundColor = 'rgba(16, 185, 129, 0.6)';

            this.charts.comparison.update();
        }
    }

    generateDayComparison() {
        const todayData = this.state.historicalData.filter(d => 
            d.timestamp.toDateString() === new Date().toDateString()).slice(-20);
        const yesterdayData = this.state.yesterdayData.slice(-20);

        if (todayData.length === 0 && yesterdayData.length === 0) return;

        const todayAvg = this.calculateAverages(todayData);
        const yesterdayAvg = this.calculateAverages(yesterdayData);

        if (this.charts.comparison) {
            this.charts.comparison.data.datasets[0].label = 'Today';
            this.charts.comparison.data.datasets[0].data = [
                parseFloat(todayAvg.cop), 
                parseFloat(todayAvg.efficiency), 
                parseFloat(todayAvg.power), 
                parseFloat(todayAvg.cost)
            ];
            this.charts.comparison.data.datasets[0].backgroundColor = 'rgba(37, 99, 235, 0.6)';

            this.charts.comparison.data.datasets[1].label = 'Yesterday';
            this.charts.comparison.data.datasets[1].data = [
                parseFloat(yesterdayAvg.cop), 
                parseFloat(yesterdayAvg.efficiency), 
                parseFloat(yesterdayAvg.power), 
                parseFloat(yesterdayAvg.cost)
            ];
            this.charts.comparison.data.datasets[1].backgroundColor = 'rgba(156, 163, 175, 0.6)';

            this.charts.comparison.update();
        }
    }

    calculateAverages(dataSet) {
        if (dataSet.length === 0) return { cop: 0, efficiency: 0, power: 0, cost: 0 };

        const sum = dataSet.reduce((acc, d) => ({
            cop: acc.cop + (d.cop || 0),
            efficiency: acc.efficiency + (d.efficiency || 0),
            power: acc.power + (d.power_consumption || 0) / 1000,
            cost: acc.cost + (d.operating_cost || 0)
        }), { cop: 0, efficiency: 0, power: 0, cost: 0 });

        const count = dataSet.length;
        return {
            cop: (sum.cop / count).toFixed(2),
            efficiency: (sum.efficiency / count).toFixed(1),
            power: (sum.power / count).toFixed(2),
            cost: (sum.cost / count).toFixed(2)
        };
    }

    // Populate yesterday data for comparison
    populateYesterdayData() {
        // Generate sample yesterday data
        for (let i = 0; i < 50; i++) {
            const timestamp = new Date();
            timestamp.setDate(timestamp.getDate() - 1);
            timestamp.setHours(Math.floor(i / 2), (i % 2) * 30, 0, 0);

            this.state.yesterdayData.push({
                timestamp: timestamp,
                cop: 3.2 + Math.random() * 1.5,
                efficiency: 65 + Math.random() * 20,
                power_consumption: 1500 + Math.random() * 1000,
                operating_cost: (1.5 + Math.random()) * this.state.settings.electricityRate
            });
        }
    }

    // Enhanced dashboard update
    updateDashboard() {
        const data = this.state.currentData;

        // Update peak time status
        const peakStatus = document.getElementById('peakStatus');
        if (peakStatus) {
            const isPeak = this.isPeakTime();
            peakStatus.textContent = isPeak ? 'PEAK HOURS' : 'NORMAL HOURS';
            peakStatus.className = `peak-status ${isPeak ? 'peak-hours' : 'normal-hours'}`;
        }

        // Update main metrics
        const elements = {
            'copValue': data.cop.toFixed(2),
            'powerValue': (data.power_consumption / 1000).toFixed(1) + ' kW',
            'supplyTempValue': Math.round(data.supply_temperature) + '°F',
            'loadValue': Math.round(data.load_factor * 100) + '%',
            'efficiencyValue': (data.efficiency || 0).toFixed(1) + '%',

            // Environmental parameters
            'outdoorTempMetric': Math.round(data.outdoor_temperature) + '°F',
            'outdoorTemp': Math.round(data.outdoor_temperature) + '°F',
            'outdoorHumidity': data.outdoor_humidity.toFixed(1) + '%',
            'atmosphericPressure': data.atmospheric_pressure.toFixed(1) + ' hPa',
            'windSpeed': data.wind_speed.toFixed(1) + ' km/h',
            'solarIrradiance': Math.round(data.solar_irradiance) + ' W/m²',

            // System status
            'supplyTemp': Math.round(data.supply_temperature) + '°F',
            'returnTemp': Math.round(data.return_temperature) + '°F',
            'highPressure': Math.round(data.high_pressure) + ' psig',
            'lowPressure': Math.round(data.low_pressure) + ' psig',
            'currentRate': '₹' + this.getCurrentElectricityRate() + '/kWh',
            'compressorSpeedDisplay': Math.round(data.compressor_speed) + '%',
            'pressureCutoffStatus': data.pressure_cutoff_active ? 'ACTIVE' : 'INACTIVE'
        };

        Object.keys(elements).forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = elements[id];
            }
        });

        // Update extremum seeking status
        const esStatus = document.getElementById('extremumSeekingStatus');
        if (esStatus) {
            const convergence = this.state.extremumSeeking.convergenceCount;
            esStatus.textContent = convergence > 8 ? 'CONVERGED' : 'SEEKING OPTIMUM';
            esStatus.className = convergence > 8 ? 'status-good' : 'status-normal';
        }

        // Update comparison title based on time
        const comparisonTitle = document.getElementById('comparisonTitle');
        const chartTitle = document.getElementById('comparisonChartTitle');
        if (this.isPeakTime()) {
            if (comparisonTitle) comparisonTitle.textContent = 'Peak vs Normal Hours Comparison';
            if (chartTitle) chartTitle.textContent = 'Peak Hours vs Normal Hours Performance';
        } else {
            if (comparisonTitle) comparisonTitle.textContent = 'Today vs Yesterday Comparison';
            if (chartTitle) chartTitle.textContent = 'Current Day vs Previous Day Performance';
        }

        this.updateCharts();
        this.generateDynamicCharts();
        this.updatePerformanceSummary();
    }

    updatePerformanceSummary() {
        const data = this.state.currentData;
        const dailyEnergyUsage = data.energy_consumed * 24;
        const dailyCostRupees = this.calculateEnergyCost(dailyEnergyUsage);

        const summaryElements = {
            'avgCOP': data.cop.toFixed(1),
            'peakEfficiency': (data.efficiency || 0).toFixed(1) + '%',
            'totalEnergy': dailyEnergyUsage.toFixed(1) + ' kWh',
            'operatingCost': this.formatRupees(dailyCostRupees),
            'optimizationSavings': this.formatRupees(dailyCostRupees * 0.197) + ' (19.7%)',
            'currentCOPDisplay': data.cop.toFixed(2),
            'convergenceStatus': Math.round(this.state.extremumSeeking.convergenceCount * 10) + '%',
            'energySavings': this.formatRupees(dailyCostRupees * 0.15) + '/day',
            'peakPremium': Math.round(((this.state.settings.peakElectricityRate / this.state.settings.electricityRate) - 1) * 100) + '% higher cost'
        };

        Object.keys(summaryElements).forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = summaryElements[id];
            }
        });
    }

    // Start data simulation
    startDataSimulation() {
        this.updateInterval = setInterval(() => {
            this.simulateRealTimeData();
            this.updateDashboard();
            this.checkForFaults();
        }, this.state.settings.updateInterval * 1000);
    }

    // Enhanced fault checking
    checkForFaults() {
        const data = this.state.currentData;
        const alerts = [];
        const currentTime = new Date();

        try {
            if (data.cop < this.state.settings.lowCopThreshold) {
                const efficiencyLoss = ((this.state.settings.targetCOP - data.cop) / this.state.settings.targetCOP * 100).toFixed(1);
                const extraCostPerDay = this.calculateEnergyCost(data.energy_consumed * 24 * 0.3);
                alerts.push({
                    type: 'error',
                    severity: 'critical',
                    title: 'Critical: Low System Efficiency',
                    message: `COP dropped to ${data.cop.toFixed(2)} (${efficiencyLoss}% below optimal)`,
                    details: `Extra cost: ${this.formatRupees(extraCostPerDay)}/day`,
                    action: 'Check refrigerant levels and clean filters immediately',
                    timestamp: currentTime,
                    icon: '🚨'
                });
            }

            if (data.power_consumption > this.state.settings.highPowerThreshold * 1000) {
                const excessPower = (data.power_consumption - this.state.settings.highPowerThreshold * 1000) / 1000;
                const extraCostPerDay = this.calculateEnergyCost(excessPower * 24);
                alerts.push({
                    type: 'warning',
                    severity: 'high',
                    title: 'High Power Consumption',
                    message: `Current: ${(data.power_consumption/1000).toFixed(1)} kW (${excessPower.toFixed(1)} kW excess)`,
                    details: `Extra cost: ${this.formatRupees(extraCostPerDay)}/day`,
                    action: 'Consider reducing load or scheduling maintenance',
                    timestamp: currentTime,
                    icon: '⚡'
                });
            }

            // Environmental alerts
            if (data.outdoor_humidity > 90) {
                alerts.push({
                    type: 'info',
                    severity: 'medium',
                    title: 'High Humidity Conditions',
                    message: `Outdoor humidity: ${data.outdoor_humidity.toFixed(1)}%`,
                    details: 'System efficiency may be reduced in high humidity',
                    action: 'Monitor system performance closely',
                    timestamp: currentTime,
                    icon: '💧'
                });
            }

            alerts.forEach(alert => {
                const existingAlert = this.state.alerts.find(existing => 
                    existing.title === alert.title && 
                    Math.abs(existing.timestamp - alert.timestamp) < 60000
                );

                if (!existingAlert) {
                    this.state.alerts.unshift(alert);
                    this.showNotification(alert.message, alert.type);
                }
            });

            if (this.state.alerts.length > 15) {
                this.state.alerts = this.state.alerts.slice(0, 15);
            }

        } catch (error) {
            console.error('Error in checkForFaults:', error);
        }
    }

    populateFaultLog() {
        // Generate sample fault history
        const faults = [
            'Low Refrigerant - 2 hours - Estimated repair cost: ₹12,500',
            'Dirty Filter - 4 hours - Maintenance cost: ₹2,500',
            'High Pressure - 1 hour - System reset cost: ₹1,200',
            'Sensor Error - 30 minutes - Calibration cost: ₹3,500'
        ];

        const faultLog = document.getElementById('faultLog');
        if (faultLog) {
            faults.forEach(fault => {
                const faultElement = document.createElement('div');
                faultElement.className = 'fault-item';
                faultElement.textContent = fault;
                faultLog.appendChild(faultElement);
            });
        }
    }

    // Utility methods
    getTimeAgo(timestamp) {
        const now = new Date();
        const diffMs = now - timestamp;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return timestamp.toLocaleDateString();
    }

    showNotification(message, type = 'info') {
        console.log(`${type.toUpperCase()}: ${message}`);

        const container = document.getElementById('notificationContainer');
        if (!container) return;

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        container.appendChild(notification);

        setTimeout(() => {
            notification.classList.add('show');
        }, 10);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 5000);
    }
}

// Enhanced initialization
function initializeAdvancedApp() {
    console.log('Initializing Advanced Heat Pump Dashboard...');

    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not available. Please check your internet connection.');

        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #ef4444;
            color: white;
            padding: 20px;
            border-radius: 8px;
            z-index: 9999;
            text-align: center;
            font-family: Arial, sans-serif;
        `;
        errorDiv.innerHTML = `
            <h3>Chart.js Failed to Load</h3>
            <p>Please check your internet connection and refresh the page.</p>
            <button onclick="location.reload()" style="background: white; color: #ef4444; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; margin-top: 10px;">Reload Page</button>
        `;
        document.body.appendChild(errorDiv);
        return;
    }

    try {
        window.heatPumpDashboard = new AdvancedHeatPumpDashboard();
        console.log('Advanced Heat Pump Dashboard initialized successfully');
    } catch (error) {
        console.error('Failed to initialize Advanced Heat Pump Dashboard:', error);
    }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAdvancedApp);
} else {
    initializeAdvancedApp();
}