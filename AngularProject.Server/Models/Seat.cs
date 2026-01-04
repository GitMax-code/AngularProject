namespace AngularProject.Server.Models
{
    public class Seat
    {
        public int Id { get; set; }
        public int number { get; set; }

        public int range { get; set; }

        public string state { get; set; }

        public int price { get; set; }

        // FK
        public int EventId { get; set; }
        public Event? Event { get; set; }
    }
}
