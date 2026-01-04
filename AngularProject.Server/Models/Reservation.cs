namespace AngularProject.Server.Models
{
    public class Reservation
    {
        public int Id { get; set; }

        public DateTime Date { get; set; }

        public string state { get; set; }
        

        // FK
        public int UserId { get; set; }
        public User? User { get; set; }

        public int SeatId { get; set; }
        public Seat? Seat { get; set; }

        public int? EventId { get; set; }
        public Event? Event { get; set; }
    }
}
