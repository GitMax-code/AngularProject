using Microsoft.EntityFrameworkCore;

namespace AngularProject.Server.Models
{
    public class ProjectDbContext : DbContext
    {
        public ProjectDbContext() { }

        public ProjectDbContext(DbContextOptions<ProjectDbContext> options) : base(options){}

        public DbSet<User> Users { get; set; }

        public DbSet<Stadium> Stadiums { get; set; }
        public DbSet<Seat> Seats { get; set; }

        public DbSet<Event> Events { get; set; }

        public DbSet<Reservation> Reservations { get; set; }

        public DbSet<Paiement> Paiements { get; set; }

    }
}
