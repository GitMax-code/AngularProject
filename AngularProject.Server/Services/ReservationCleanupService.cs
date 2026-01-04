using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.SignalR;
using AngularProject.Server.Hubs;
using AngularProject.Server.Models;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace AngularProject.Server.Services
{
    /// <summary>
    /// Service en arrière-plan qui nettoie automatiquement les réservations expirées
    /// </summary>
    public class ReservationCleanupService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<ReservationCleanupService> _logger;
        private readonly IHubContext<ReservationHub> _hubContext;
        private readonly int _timeoutMinutes;
        private readonly int _checkIntervalSeconds;

        public ReservationCleanupService(
            IServiceProvider serviceProvider,
            ILogger<ReservationCleanupService> logger,
            IHubContext<ReservationHub> hubContext,
            IConfiguration configuration)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
            _hubContext = hubContext;

            // Lire la config (défaut: 10 minutes)
            _timeoutMinutes = configuration.GetValue<int>("ReservationTimeoutMinutes", 10);

            // Vérifier toutes les 30 secondes
            _checkIntervalSeconds = configuration.GetValue<int>("CleanupCheckIntervalSeconds", 30);

            _logger.LogInformation($"🕐 Service de nettoyage démarré. Timeout: {_timeoutMinutes} min, Vérification: {_checkIntervalSeconds}s");
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🚀 Service de nettoyage en cours d'exécution");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await CleanupExpiredReservations();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "❌ Erreur lors du nettoyage des réservations");
                }

                // Attendre avant la prochaine vérification
                await Task.Delay(TimeSpan.FromSeconds(_checkIntervalSeconds), stoppingToken);
            }
        }

        private async Task CleanupExpiredReservations()
        {
            using (var scope = _serviceProvider.CreateScope())
            {
                var reservationService = scope.ServiceProvider.GetRequiredService<IReservationService>();
                var seatService = scope.ServiceProvider.GetRequiredService<ISeatService>();

                // Récupérer toutes les réservations
                var allReservations = await reservationService.List();

                // ✨ MODIFIÉ : Utiliser le champ Date existant
                // Filtrer les réservations confirmées non payées et expirées
                var expiredReservations = allReservations
                    .Where(r => r.state == "confirmed" &&
                                (DateTime.UtcNow - r.Date).TotalMinutes > _timeoutMinutes)
                    .ToList();

                if (expiredReservations.Any())
                {
                    _logger.LogInformation($"🧹 {expiredReservations.Count} réservation(s) expirée(s) trouvée(s)");

                    foreach (var reservation in expiredReservations)
                    {
                        try
                        {
                            // 1. Récupérer le siège
                            var seat = await seatService.Get(reservation.SeatId);

                            if (seat != null)
                            {
                                // 2. Libérer le siège
                                seat.state = "available";
                                await seatService.Update(seat);

                                _logger.LogInformation($"✅ Siège {seat.Id} libéré (réservation {reservation.Id} expirée)");
                            }

                            // 3. Supprimer la réservation
                            await reservationService.Delete(reservation.Id);

                            _logger.LogInformation($"🗑️ Réservation {reservation.Id} supprimée");

                            // 4. Notifier tous les clients via SignalR
                            await _hubContext.Clients.All.SendAsync(
                                "SeatCancelled",
                                reservation.EventId,
                                reservation.SeatId
                            );

                            _logger.LogInformation($"📤 Notification SignalR envoyée (Event {reservation.EventId}, Seat {reservation.SeatId})");
                        }
                        catch (Exception ex)
                        {
                            _logger.LogError(ex, $"❌ Erreur lors du nettoyage de la réservation {reservation.Id}");
                        }
                    }
                }
            }
        }

        public override Task StopAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🛑 Service de nettoyage arrêté");
            return base.StopAsync(stoppingToken);
        }
    }
}