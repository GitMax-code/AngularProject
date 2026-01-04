namespace AngularProject.Server.Models
{
    public class Paiement
    {
        public int Id { get; set; }
        public string Reference { get; set; }
        public int price { get; set; }
        public string Statut { get; set; }

        // FK
        public int ReservationId { get; set; }
        public Reservation? Reservation { get; set; }
    }
}
