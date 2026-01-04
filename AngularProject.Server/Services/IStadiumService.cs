using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface IStadiumService
    {
        Task<IEnumerable<Stadium>> List();
        Task<Stadium?> Get(int id);
        Task<Stadium> Create(Stadium stadium);
        Task<Stadium?> Update(Stadium stadium);
        Task<bool> Delete(int id);
    }
}
