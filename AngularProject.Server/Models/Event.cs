using System;
using System.Text.Json.Serialization;
namespace AngularProject.Server.Models
{
    public class Event
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public DateOnly Date {  get; set; }
        public string Description { get; set; }

        // FK
        public int StadiumId { get; set; }
       // [JsonIgnore] // facultatif
        public Stadium? Stadium { get; set; }
    }
}
