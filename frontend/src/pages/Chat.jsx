import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const Chat = () => {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const typingTimeoutRef = useRef(null);
  
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  
  const userInfo = JSON.parse(localStorage.getItem('userInfo'));

  useEffect(() => {
    if (!userInfo || !userInfo.token) {
      navigate('/login');
      return;
    }

    const newSocket = io('http://localhost:5000', {
      auth: { token: userInfo.token }
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connect error:', err);
    });

    newSocket.on('initial_messages', (initialMsgs) => {
      setMessages(initialMsgs);
    });

    newSocket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    newSocket.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    newSocket.on('user_typing', (username) => {
      setTypingUsers((prev) => new Set([...prev, username]));
    });

    newSocket.on('user_stop_typing', (username) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(username);
        return newSet;
      });
    });

    setSocket(newSocket);

    return () => newSocket.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleSend = (e) => {
    e.preventDefault();
    if (content.trim() && socket) {
      socket.emit('send_message', { content });
      socket.emit('stop_typing', userInfo.username);
      setContent('');
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleTyping = (e) => {
    setContent(e.target.value);
    if (!socket) return;
    
    socket.emit('typing', userInfo.username);
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', userInfo.username);
    }, 2000);
  };

  const handleLogout = () => {
    localStorage.removeItem('userInfo');
    navigate('/login');
  };

  return (
    <div className="chat-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h3>ChatApp</h3>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
        <div className="sidebar-user-info">
          Welcome, <strong>{userInfo?.username}</strong>!
        </div>
        <div className="online-users-list">
          <h4>Online Users ({onlineUsers.length})</h4>
          <ul>
            {onlineUsers.map(user => (
              <li key={user.id}>
                <span className="status-dot"></span>
                {user.username} {user.id === userInfo?._id ? '(You)' : ''}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="chat-area">
        <div className="chat-header">
          <strong>Global Room</strong>
        </div>
        <div className="messages">
          {messages.map((m, i) => {
            const isSelf = m.sender._id === userInfo?._id;
            const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            return (
              <div key={i} className={`message ${isSelf ? 'self' : 'other'}`}>
                <div className="message-sender">{m.sender?.username || 'Unknown'}</div>
                <div className="message-bubble">
                  {m.content}
                  {time && <span className="message-time">{time}</span>}
                </div>
              </div>
            );
          })}
          {typingUsers.size > 0 && (
            <div className="typing-indicator">
              {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <form className="chat-input-container" onSubmit={handleSend}>
          <input 
            type="text" 
            placeholder="Type a message..." 
            value={content} 
            onChange={handleTyping}
          />
          <button type="submit">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat;
