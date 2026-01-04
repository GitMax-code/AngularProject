namespace AngularProject.Server.Models
{
    public class Stadium
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public int Capacity { get; set; }
        public string TarifZone { get; set; } // JSON string

        public int Length { get; set; }   // Longueur
        public int Width { get; set; }    // Largeur
    }
}
