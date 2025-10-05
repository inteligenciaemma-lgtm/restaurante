<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Panel de Socio - GastroPyme</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        /* Estilos Mínimos para Funcionalidad */
        body { font-family: sans-serif; background-color: #f7fafc; }
        .kpi-card { background-color: white; border-radius: 0.5rem; padding: 1.5rem; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
        .chart-container { position: relative; height: 300px; width: 100%; }
        .tooltip {
            position: absolute;
            background-color: #333;
            color: white;
            padding: 5px 10px;
            border-radius: 4px;
            font-size: 12px;
            visibility: hidden;
            opacity: 0;
            transition: opacity 0.2s;
            bottom: 110%;
            left: 50%;
            transform: translateX(-50%);
        }
    </style>
</head>
<body>

    <main id="partner-dashboard" class="container mx-auto p-4 md:p-8 space-y-8">

        <!-- 1. Encabezado y Bienvenida -->
        <header class="flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
                <h1 class="text-3xl font-bold text-gray-800">Bienvenido, <span id="partner-name"></span></h1>
                <p class="text-gray-600">Este es tu centro de control para hacer crecer tu negocio.</p>
            </div>
            <div class="mt-4 md:mt-0 text-right">
                <p class="text-sm text-gray-500">Nivel de Socio:</p>
                <p class="text-xl font-semibold text-blue-600" id="partner-level"></p>
            </div>
        </header>

        <!-- 2. KPIs Principales -->
        <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div class="kpi-card">
                <h3 class="text-gray-500">Clientes Activos</h3>
                <p class="text-3xl font-bold text-gray-800" id="kpi-clients"></p>
            </div>
            <div class="kpi-card">
                <h3 class="text-gray-500">Ingreso Mensual Recurrente (Comisión)</h3>
                <p class="text-3xl font-bold text-green-600" id="kpi-mrr"></p>
            </div>
             <div class="kpi-card">
                <h3 class="text-gray-500">Ganancias Totales (Histórico)</h3>
                <p class="text-3xl font-bold text-gray-800" id="kpi-total-earnings"></p>
            </div>
            <div class="kpi-card">
                <h3 class="text-gray-500">Próximo Pago Estimado</h3>
                <p class="text-3xl font-bold text-gray-800" id="kpi-next-payout"></p>
            </div>
        </section>

        <!-- 3. Herramientas de Referido -->
        <section class="kpi-card">
            <h2 class="text-xl font-bold text-gray-800 mb-4">Tus Herramientas para Vender</h2>
            <div class="space-y-4">
                <div>
                    <label for="referral-link" class="block text-sm font-medium text-gray-700">Tu Enlace Único de Referido:</label>
                    <div class="mt-1 flex rounded-md shadow-sm">
                        <input type="text" id="referral-link" class="flex-1 block w-full rounded-none rounded-l-md sm:text-sm border-gray-300 p-2 bg-gray-100" readonly>
                        <button id="copy-link-btn" class="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-r-md text-gray-700 bg-gray-50 hover:bg-gray-100">
                            Copiar
                            <span id="copy-tooltip" class="tooltip">¡Copiado!</span>
                        </button>
                    </div>
                </div>
                 <div>
                    <label for="referral-code" class="block text-sm font-medium text-gray-700">Tu Código de Descuento:</label>
                    <div class="mt-1">
                         <input type="text" id="referral-code" class="block w-full max-w-xs rounded-md sm:text-sm border-gray-300 p-2 bg-gray-100" readonly>
                    </div>
                </div>
            </div>
        </section>

        <!-- 4. Contenido Principal: Clientes y Comisiones -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <!-- Lista de Clientes -->
            <div class="lg:col-span-2 kpi-card">
                 <h2 class="text-xl font-bold text-gray-800 mb-4">Tus Restaurantes Referidos</h2>
                 <div class="overflow-x-auto">
                    <table class="min-w-full divide-y divide-gray-200">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Restaurante</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha de Registro</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comisión Mensual</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                            </tr>
                        </thead>
                        <tbody id="client-list-body" class="bg-white divide-y divide-gray-200">
                            <!-- Filas generadas por JS -->
                        </tbody>
                    </table>
                 </div>
            </div>

            <!-- Estructura de Comisiones -->
            <div class="kpi-card">
                 <h2 class="text-xl font-bold text-gray-800 mb-4">Niveles de Socio</h2>
                 <ul id="commission-tiers-list" class="space-y-4">
                    <!-- Items generados por JS -->
                 </ul>
                 <p class="text-sm text-gray-600 mt-4">¡Estás a <span id="clients-to-next-level" class="font-bold"></span> clientes de alcanzar el siguiente nivel!</p>
            </div>
        </div>

        <!-- 5. Gráfico de Ganancias -->
        <section class="kpi-card">
            <h2 class="text-xl font-bold text-gray-800 mb-4">Resumen de Tus Ganancias (Últimos 6 meses)</h2>
            <div class="chart-container">
                <canvas id="earnings-chart"></canvas>
            </div>
        </section>

         <!-- 6. Bono de Liderazgo -->
        <section class="kpi-card">
            <h2 class="text-xl font-bold text-gray-800 mb-4">Tu Equipo de Socios Referidos (<span id="bonus-percentage"></span>% Bono de Liderazgo)</h2>
             <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Socio Referido</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ventas Generadas (Mes)</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tu Bono (Mes)</th>
                        </tr>
                    </thead>
                    <tbody id="referral-list-body" class="bg-white divide-y divide-gray-200">
                        <!-- Filas generadas por JS -->
                    </tbody>
                     <tfoot class="bg-gray-50">
                        <tr>
                            <td class="px-6 py-3 text-left text-sm font-bold text-gray-800" colspan="2">Total Bono de Liderazgo (Este Mes)</td>
                            <td id="total-bonus" class="px-6 py-3 text-left text-sm font-bold text-green-600"></td>
                        </tr>
                    </tfoot>
                </table>
             </div>
        </section>

    </main>

    <script>
    // --- INICIO DEL CÓDIGO JS ---

    // =============================================
    // 1. SIMULACIÓN DE DATOS (BASE DE DATOS TEMPORAL)
    // =============================================
    const mockData = {
        partner: {
            id: 'socio123',
            name: 'Carlos Rodríguez',
            referralCode: 'CARLOSGANA30',
        },
        clients: [
            { name: 'La Brasa Roja', signupDate: '2025-08-01', monthlyCommission: 40800, status: 'Activo' },
            { name: 'El Corral', signupDate: '2025-08-05', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Sushi Bar Local', signupDate: '2025-07-15', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Café de la Esquina', signupDate: '2025-07-20', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Pizzería Donatello', signupDate: '2025-06-10', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Restaurante Típico', signupDate: '2025-06-02', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Bar El Nocturno', signupDate: '2025-05-18', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Frutería La Fresca', signupDate: '2025-05-09', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Asadero Central', signupDate: '2025-04-25', monthlyCommission: 40800, status: 'Activo' },
            { name: 'Tacos & Cerveza', signupDate: '2025-08-28', monthlyCommission: 0, status: 'Pendiente' },
            { name: 'Sopas de Mamá', signupDate: '2025-03-11', monthlyCommission: 40800, status: 'Activo' },
        ],
        earningsHistory: [
            { month: 'Mar', implementation: 160650, recurring: 40800 },
            { month: 'Abr', implementation: 160650, recurring: 81600 },
            { month: 'May', implementation: 321300, recurring: 163200 },
            { month: 'Jun', implementation: 321300, recurring: 244800 },
            { month: 'Jul', implementation: 321300, recurring: 326400 },
            { month: 'Ago', implementation: 321300, recurring: 408000 },
        ],
        referredPartners: [
            { name: 'Ana Gomez', monthlySales: 816000 },
            { name: 'Luis Fernandez', monthlySales: 408000 },
        ]
    };

    const commissionTiers = [
        { level: 'Bronce', clientsRequired: '1-10', directCommission: 30, leadershipBonus: 0 },
        { level: 'Plata', clientsRequired: '11-25', directCommission: 35, leadershipBonus: 5 },
        { level: 'Oro', clientsRequired: '26+', directCommission: 40, leadershipBonus: 7 },
    ];

    // =============================================
    // 2. LÓGICA DE LA APLICACIÓN
    // =============================================
    document.addEventListener('DOMContentLoaded', () => {
        
        // --- Cálculos iniciales ---
        const activeClients = mockData.clients.filter(c => c.status === 'Activo');
        const activeClientsCount = activeClients.length;
        const currentTier = commissionTiers.slice().reverse().find(t => activeClientsCount >= parseInt(t.clientsRequired.split('-')[0])) || commissionTiers[0];
        const mrr = activeClients.reduce((sum, client) => sum + client.monthlyCommission, 0);
        const totalEarnings = mockData.earningsHistory.reduce((sum, month) => sum + month.implementation + month.recurring, 0);

        // --- Renderizado de componentes ---
        renderHeader(mockData.partner.name, currentTier.level);
        renderKPIs(activeClientsCount, mrr, totalEarnings);
        renderReferralTools(mockData.partner.referralCode);
        renderClientList(mockData.clients);
        renderCommissionTiers(commissionTiers, activeClientsCount);
        renderEarningsChart(mockData.earningsHistory);
        renderReferredPartners(mockData.referredPartners, currentTier);

    });

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);
    }

    function renderHeader(name, level) {
        document.getElementById('partner-name').textContent = name;
        document.getElementById('partner-level').textContent = level;
    }

    function renderKPIs(clientCount, mrr, totalEarnings) {
        document.getElementById('kpi-clients').textContent = clientCount;
        document.getElementById('kpi-mrr').textContent = formatCurrency(mrr);
        document.getElementById('kpi-total-earnings').textContent = formatCurrency(totalEarnings);
        document.getElementById('kpi-next-payout').textContent = formatCurrency(mrr); // Simplificación
    }

    function renderReferralTools(code) {
        const link = `https://gastropyme.com/registro?ref=${code}`;
        const linkInput = document.getElementById('referral-link');
        linkInput.value = link;
        document.getElementById('referral-code').value = code;

        document.getElementById('copy-link-btn').addEventListener('click', () => {
            linkInput.select();
            document.execCommand('copy');

            const tooltip = document.getElementById('copy-tooltip');
            tooltip.style.visibility = 'visible';
            tooltip.style.opacity = '1';
            setTimeout(() => {
                tooltip.style.visibility = 'hidden';
                tooltip.style.opacity = '0';
            }, 2000);
        });
    }

    function renderClientList(clients) {
        const tbody = document.getElementById('client-list-body');
        tbody.innerHTML = ''; // Limpiar la tabla
        clients.forEach(client => {
            const statusClass = client.status === 'Activo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
            const row = `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${client.name}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${client.signupDate}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">${formatCurrency(client.monthlyCommission)}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm">
                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusClass}">
                            ${client.status}
                        </span>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }

    function renderCommissionTiers(tiers, currentClients) {
        const list = document.getElementById('commission-tiers-list');
        list.innerHTML = '';
        tiers.forEach(tier => {
            const isCurrent = currentClients >= parseInt(tier.clientsRequired.split('-')[0]) && (tier.clientsRequired.split('-')[1] ? currentClients <= parseInt(tier.clientsRequired.split('-')[1]) : true);
            const itemClass = isCurrent ? 'border-blue-500 bg-blue-50' : 'border-gray-200';
            const item = `
                <li class="p-4 border-2 ${itemClass} rounded-lg">
                    <p class="font-bold text-lg">${tier.level} <span class="text-sm font-normal text-gray-500">(${tier.clientsRequired} clientes)</span></p>
                    <p><span class="font-semibold">${tier.directCommission}%</span> Comisión Directa</p>
                    ${tier.leadershipBonus > 0 ? `<p><span class="font-semibold">${tier.leadershipBonus}%</span> Bono de Liderazgo</p>` : ''}
                </li>
            `;
            list.innerHTML += item;
        });
        
        const nextTier = tiers.find(t => currentClients < parseInt(t.clientsRequired.split('-')[0]));
        if (nextTier) {
            const clientsNeeded = parseInt(nextTier.clientsRequired.split('-')[0]) - currentClients;
            document.getElementById('clients-to-next-level').textContent = clientsNeeded;
        } else {
             document.getElementById('clients-to-next-level').parentElement.textContent = "¡Has alcanzado el nivel máximo! ¡Felicidades!";
        }
    }

    function renderReferredPartners(partners, currentTier) {
        const tbody = document.getElementById('referral-list-body');
        const bonusPercentageSpan = document.getElementById('bonus-percentage');
        tbody.innerHTML = '';
        
        let totalBonus = 0;
        const bonusRate = currentTier.leadershipBonus / 100;
        bonusPercentageSpan.textContent = currentTier.leadershipBonus;

        if (bonusRate === 0) {
            tbody.innerHTML = `<tr><td colspan="3" class="text-center py-4 text-gray-500">Alcanza el nivel Plata para empezar a ganar bonos de liderazgo.</td></tr>`;
            document.getElementById('total-bonus').textContent = formatCurrency(0);
            return;
        }

        partners.forEach(partner => {
            const bonus = partner.monthlySales * bonusRate;
            totalBonus += bonus;
            const row = `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${partner.name}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formatCurrency(partner.monthlySales)}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">${formatCurrency(bonus)}</td>
                </tr>
            `;
            tbody.innerHTML += row;
        });

        document.getElementById('total-bonus').textContent = formatCurrency(totalBonus);
    }

    function renderEarningsChart(history) {
        const ctx = document.getElementById('earnings-chart').getContext('2d');
        const labels = history.map(item => item.month);
        const implementationData = history.map(item => item.implementation);
        const recurringData = history.map(item => item.recurring);

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Ganancia por Implementación',
                        data: implementationData,
                        backgroundColor: '#a7f3d0', // green-200
                        borderColor: '#10b981', // green-500
                        borderWidth: 1
                    },
                    {
                        label: 'Ganancia Recurrente (Mensual)',
                        data: recurringData,
                        backgroundColor: '#60a5fa', // blue-400
                        borderColor: '#2563eb', // blue-600
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { stacked: true },
                    y: { 
                        stacked: true,
                        ticks: {
                            callback: function(value) { return formatCurrency(value); }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += formatCurrency(context.parsed.y);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }

    // --- FIN DEL CÓDIGO JS ---
    </script>
</body>
</html>

2. Tu Comisión: La Más Atractiva del Mercado
Ganas un porcentaje de TODO lo que pague tu cliente, tanto del pago inicial como de CADA mensualidad.

Nivel de Socio	Clientes Activos	Comisión Directa	Bono de Liderazgo (Ganas por las ventas de tus referidos)
Socio Bronce	1 - 15	30%	N/A
Socio Plata	16 - 30	35%	5% de las ventas de tu equipo
Socio Oro	31+	40%	7% de las ventas de tu equipo

Exportar a Hojas de cálculo
Tu Hoja de Ruta Financiera: Proyecciones Reales
Aquí no hay promesas vacías, solo matemáticas. Veamos tu potencial de ganancias.

FASE 1: Tu Primer Mes (Socio Bronce)
Tu Meta: Conseguir tus primeros 5 restaurantes.

GANANCIA INMEDIATA (Pago Único por Implementación):

5 clientes x $357.000 (precio con dto.) x 30% = $535.500 COP

Este dinero lo recibes en tu primer mes.

INGRESO PASIVO MENSUAL (Tu "Renta"):

5 clientes x $136.000 (mensualidad con dto.) x 30% = $204.000 COP

Este dinero lo recibirás CADA MES sin hacer nada más, mientras los clientes sigan activos.

FASE 2: Consolidación (Socio Plata - Próximos 6 Meses)
Tu Meta: Llegar a 16 restaurantes y referir a 2 amigos que se conviertan en Socios Bronce (cada uno con 5 clientes).

INGRESO PASIVO MENSUAL (Comisión Directa):

16 clientes x $136.000 x 35% = $761.600 COP / mes

INGRESO PASIVO MENSUAL (Bono de Liderazgo):

Tu equipo vende: 10 clientes x $136.000 = $1.360.000

Tu bono (5%): $68.000 COP / mes

TOTAL DE TU INGRESO PASIVO MENSUAL:

$761.600 + $68.000 = $829.600 COP cada mes.

En aproximadamente 6 meses, puedes construir un ingreso pasivo mensual superior a $800.000, dedicándole el tiempo que tú decidas.

