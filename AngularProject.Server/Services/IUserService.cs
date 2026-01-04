using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface IUserService
    {
        Task<IEnumerable<User>> List();
        Task<User?> Get(int id);
        Task<User> Create(User user);
        Task<User?> Update(User user);
        Task<bool> Delete(int id);

    }
}
