using AngularProject.Server.Models;
using Microsoft.EntityFrameworkCore;
using System;


namespace AngularProject.Server.Services
{
    public class UserService : IUserService
    {
        private readonly ProjectDbContext _context;

        public UserService(ProjectDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<User>> List()
        {
            return await _context.Users.ToListAsync();
        }

        public async Task<User?> Get(int id)
        {
            return await _context.Users.FindAsync(id);
        }

        public async Task<User> Create(User user)
        {
            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            return user;
        }

        public async Task<User?> Update(User user)
        {
            var existingUser = await _context.Users.FindAsync(user.Id);
            if (existingUser == null)
                return null;

            existingUser.Username = user.Username;
            existingUser.EmailAddress = user.EmailAddress;

            // Ne mettre à jour le mot de passe que s'il est fourni
            if (!string.IsNullOrEmpty(user.Password))
            {
                existingUser.Password = user.Password;
            }

            existingUser.GivenName = user.GivenName;
            existingUser.Surname = user.Surname;
            existingUser.Role = user.Role;

            await _context.SaveChangesAsync();
            return existingUser;
        }

        public async Task<bool> Delete(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return false;

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
