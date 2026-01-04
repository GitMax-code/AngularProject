using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface IEventService
    {
        Task<IEnumerable<Event>> List();
        Task<Event?> Get(int id);
        Task<Event> Create(Event _event);
        Task<Event?> Update(Event _event);
        Task<bool> Delete(int id);
    }
}
