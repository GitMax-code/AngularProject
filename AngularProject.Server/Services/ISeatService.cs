using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface ISeatService
    {
        Task<IEnumerable<Seat>> List();
        Task<Seat?> Get(int id);
        Task<Seat> Create(Seat seat);
        Task<Seat?> Update(Seat seat);
        Task<bool> Delete(int id);
    }
}
