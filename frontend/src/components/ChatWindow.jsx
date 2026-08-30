import React, { useState, useEffect, useRef } from 'react';
import { loginAndGenerateUserSig } from '../services/userServices';
import {
  UIKitProvider,
  useLoginState,
  LoginStatus,
  ConversationList,
  Chat,
  ChatHeader,
  MessageList,
  MessageInput,
  ContactList,
  ContactInfo,
  Avatar,
  useConversationListState,
} from '@tencentcloud/chat-uikit-react';
import { IoLogoWechat, IoPeople, IoSend } from 'react-icons/io5';
import { IoMdLogOut, IoMdArrowRoundBack, IoMdClose, IoMdCheckmark } from 'react-icons/io';
import { MdEdit } from 'react-icons/md';

const SDKAPPID = process.env.REACT_APP_TRTC_APP_ID;

const ChatWindow = () => {
  const [userSig, setUserSig] = useState('');
  const [loading, setLoading] = useState(true);

  const userID =
    localStorage.getItem('trtc_userID') ||
    localStorage.getItem('trtc_userId') ||
    '';

  useEffect(() => {
    const fetchSig = async () => {
      try {
        const res = await loginAndGenerateUserSig(userID);
        if (res.success) {
          setUserSig(res.user?.userSig || res.userSig || res.data?.userSig);
        }
      } catch (error) {
        console.error('Sig error:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userID) {
      fetchSig();
    } else {
      setLoading(false);
    }
  }, [userID]);

  if (loading || !userSig || !userID || !SDKAPPID) {
    return <LoadingScreen />;
  }

  return (
    <UIKitProvider
      SDKAppID={Number(SDKAPPID)}
      userID={userID}
      userSig={userSig}
      theme='light'
      language='en-US'
    >
      <ChatContentWrapper SDKAPPID={SDKAPPID} userID={userID} userSig={userSig} />
    </UIKitProvider>
  );
};

function ChatContentWrapper({ SDKAPPID, userID, userSig }) {
  const [activeTab, setActiveTab] = useState('chats');
  const [mobileView, setMobileView] = useState('list');
  const [showProfile, setShowProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Profile Form State
  const [profileData, setProfileData] = useState(() => {
    const saved = localStorage.getItem(`profile_${userID}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return {
      nickName: localStorage.getItem('trtc_nickName') || userID,
      signature: '',
      gender: 'Not set',
      allowType: 'Allow any user to add you as friend',
      birthday: '',
    };
  });

  const [editForm, setEditForm] = useState(profileData);
  const profileRef = useRef(null);

  const { status } = useLoginState({
    SDKAppID: Number(SDKAPPID),
    userID,
    userSig,
  });

  // Automatically sync existing nickname and signature to Tencent Cloud on login
  useEffect(() => {
    if (status === LoginStatus.SYNC_OK || status === LoginStatus.SUCCESS) {
      const tim = window.tim || window.chat;
      if (tim && typeof tim.updateMyProfile === 'function' && profileData.nickName) {
        tim.updateMyProfile({
          nick: profileData.nickName,
          selfSignature: profileData.signature,
        }).catch(() => {});
      }
    }
  }, [status, profileData.nickName, profileData.signature]);

  // Close profile popup when clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
        setIsEditing(false);
      }
    };
    if (showProfile) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfile]);

  const handleSaveProfile = async () => {
    // 1. Update local storage for instant render
    setProfileData(editForm);
    localStorage.setItem(`profile_${userID}`, JSON.stringify(editForm));
    localStorage.setItem('trtc_nickName', editForm.nickName);
    setIsEditing(false);

    // 2. Synchronize Nickname & Details to Tencent Cloud Servers so other users can see it
    try {
      const tim = window.tim || window.chat;
      if (tim && typeof tim.updateMyProfile === 'function') {
        await tim.updateMyProfile({
          nick: editForm.nickName,
          selfSignature: editForm.signature,
          gender:
            editForm.gender === 'Male'
              ? 'Gender_Type_Male'
              : editForm.gender === 'Female'
              ? 'Gender_Type_Female'
              : 'Gender_Type_Unknown',
          allowType:
            editForm.allowType === 'Decline all friend requests'
              ? 'AllowType_Type_DenyAny'
              : editForm.allowType === 'Need confirmation to add friend'
              ? 'AllowType_Type_NeedConfirm'
              : 'AllowType_Type_AllowAny',
        });
      }
    } catch (err) {
      console.warn('Profile sync warning:', err);
    }
  };

  const handleCancelEdit = () => {
    setEditForm(profileData);
    setIsEditing(false);
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  if (status !== LoginStatus.SYNC_OK && status !== LoginStatus.SUCCESS) {
    if (status === LoginStatus.ERROR) {
      return (
        <div className='h-screen w-full flex items-center justify-center bg-white font-bold text-red-500'>
          Sync Error. Please check your App ID & UserSig.
        </div>
      );
    }
    return <LoadingScreen />;
  }

  return (
    <div className='flex flex-row h-screen w-full overflow-hidden bg-white relative'>
      {/* Left Navigation Sidebar (Visible on both Mobile and Desktop) */}
      <nav className='w-16 md:w-20 bg-gray-900 flex flex-col justify-between items-center py-4 md:py-6 text-white flex-shrink-0 z-30 relative shadow-md'>
        <div className='w-full flex flex-col items-center gap-4 md:gap-6'>
          <div
            className='cursor-pointer hover:ring-2 ring-indigo-500 rounded-full transition-all'
            onClick={() => {
              setEditForm(profileData);
              setShowProfile((prev) => !prev);
              setIsEditing(false);
            }}
            title='View Profile'
          >
            <Avatar size={38} />
          </div>

          <div className='w-8 md:w-10 h-[1px] bg-gray-700'></div>

          <TabButton
            active={activeTab === 'chats'}
            onClick={() => {
              setActiveTab('chats');
              setMobileView('list');
            }}
            icon={<IoLogoWechat size={22} />}
            label='Chats'
          />

          <TabButton
            active={activeTab === 'contacts'}
            onClick={() => {
              setActiveTab('contacts');
              setMobileView('list');
            }}
            icon={<IoPeople size={22} />}
            label='Contacts'
          />
        </div>

        <TabButton onClick={handleLogout} icon={<IoMdLogOut size={22} />} label='Logout' />

        {/* Profile Modal Popover */}
        {showProfile && (
          <div
            ref={profileRef}
            className='fixed md:absolute left-16 md:left-20 top-4 ml-2 w-[85vw] max-w-[340px] md:w-80 bg-white text-gray-800 rounded-xl shadow-2xl border border-gray-100 p-5 z-50 flex flex-col font-sans'
          >
            <div className='flex items-start justify-between pb-3 border-b border-gray-100'>
              <div className='flex items-center gap-3 overflow-hidden'>
                <Avatar size={44} />
                <div className='flex flex-col overflow-hidden'>
                  {isEditing ? (
                    <input
                      type='text'
                      value={editForm.nickName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, nickName: e.target.value })
                      }
                      placeholder='Nickname'
                      className='border rounded px-2 py-0.5 text-xs font-semibold text-gray-900 outline-none focus:border-indigo-500'
                    />
                  ) : (
                    <h3 className='font-bold text-sm text-gray-900 truncate'>
                      {profileData.nickName || userID}
                    </h3>
                  )}
                  <span className='text-[11px] text-gray-400 font-medium'>ID: {userID}</span>
                </div>
              </div>

              <div className='flex items-center gap-1'>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className='p-1.5 text-gray-400 hover:text-indigo-600 rounded-md hover:bg-gray-100 transition'
                    title='Edit Profile'
                  >
                    <MdEdit size={16} />
                  </button>
                ) : (
                  <button
                    onClick={handleSaveProfile}
                    className='p-1.5 text-green-600 hover:text-green-700 rounded-md hover:bg-green-50 transition'
                    title='Save'
                  >
                    <IoMdCheckmark size={18} />
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowProfile(false);
                    setIsEditing(false);
                  }}
                  className='p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition'
                >
                  <IoMdClose size={18} />
                </button>
              </div>
            </div>

            <div className='pt-3 space-y-3 text-xs'>
              <div>
                <div className='text-gray-400 text-[10px] font-semibold uppercase tracking-wide'>
                  Signature
                </div>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={editForm.signature}
                    onChange={(e) =>
                      setEditForm({ ...editForm, signature: e.target.value })
                    }
                    placeholder='Add status message...'
                    className='w-full mt-1 p-1.5 text-xs border rounded-md outline-none focus:border-indigo-500'
                  />
                ) : (
                  <div className='text-gray-700 mt-0.5 font-normal'>
                    {profileData.signature || '-'}
                  </div>
                )}
              </div>

              <div>
                <div className='text-gray-400 text-[10px] font-semibold uppercase tracking-wide'>
                  Gender
                </div>
                {isEditing ? (
                  <select
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm({ ...editForm, gender: e.target.value })
                    }
                    className='w-full mt-1 p-1 text-xs border rounded-md outline-none focus:border-indigo-500 bg-white'
                  >
                    <option value='Not set'>Not set</option>
                    <option value='Male'>Male</option>
                    <option value='Female'>Female</option>
                    <option value='Other'>Other</option>
                  </select>
                ) : (
                  <div className='text-gray-700 mt-0.5 font-normal'>
                    {profileData.gender}
                  </div>
                )}
              </div>

              <div>
                <div className='text-gray-400 text-[10px] font-semibold uppercase tracking-wide'>
                  Friend Request
                </div>
                {isEditing ? (
                  <select
                    value={editForm.allowType}
                    onChange={(e) =>
                      setEditForm({ ...editForm, allowType: e.target.value })
                    }
                    className='w-full mt-1 p-1 text-xs border rounded-md outline-none focus:border-indigo-500 bg-white'
                  >
                    <option value='Allow any user to add you as friend'>
                      Allow any user to add you as friend
                    </option>
                    <option value='Need confirmation to add friend'>
                      Need confirmation to add friend
                    </option>
                    <option value='Decline all friend requests'>
                      Decline all friend requests
                    </option>
                  </select>
                ) : (
                  <div className='text-gray-700 mt-0.5 font-normal'>
                    {profileData.allowType}
                  </div>
                )}
              </div>

              <div>
                <div className='text-gray-400 text-[10px] font-semibold uppercase tracking-wide'>
                  Birthday
                </div>
                {isEditing ? (
                  <input
                    type='date'
                    value={editForm.birthday}
                    onChange={(e) =>
                      setEditForm({ ...editForm, birthday: e.target.value })
                    }
                    className='w-full mt-1 p-1 text-xs border rounded-md outline-none focus:border-indigo-500'
                  />
                ) : (
                  <div className='text-gray-700 mt-0.5 font-normal'>
                    {profileData.birthday || '-'}
                  </div>
                )}
              </div>
            </div>

            {isEditing && (
              <div className='flex gap-2 mt-4 pt-2 border-t border-gray-100'>
                <button
                  onClick={handleSaveProfile}
                  className='flex-1 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-md hover:bg-indigo-700 transition'
                >
                  Save
                </button>
                <button
                  onClick={handleCancelEdit}
                  className='py-1 px-3 border border-gray-200 text-gray-600 text-xs font-semibold rounded-md hover:bg-gray-50 transition'
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Main Content Workspace */}
      <main className='flex-1 flex overflow-hidden bg-white relative h-full'>
        {activeTab === 'chats' && (
          <ChatView mobileView={mobileView} setMobileView={setMobileView} />
        )}

        {activeTab === 'contacts' && (
          <>
            <div
              className={`${
                mobileView === 'list' ? 'flex' : 'hidden'
              } md:flex w-full md:w-80 lg:w-96 border-r border-gray-200 flex-col h-full`}
            >
              <div className='h-16 flex items-center px-4 border-b bg-gray-50 flex-shrink-0 font-bold text-gray-800 text-lg'>
                Contacts
              </div>
              <div className='flex-1 overflow-y-auto'>
                <ContactList onContactItemClick={() => setMobileView('detail')} />
              </div>
            </div>
            <div
              className={`${
                mobileView === 'detail' ? 'flex' : 'hidden'
              } md:flex flex-1 flex-col h-full bg-white`}
            >
              <div className='md:hidden h-14 flex items-center px-4 border-b bg-white flex-shrink-0'>
                <button
                  onClick={() => setMobileView('list')}
                  className='text-indigo-600 font-bold flex items-center gap-2'
                >
                  <IoMdArrowRoundBack size={18} /> Back
                </button>
              </div>
              <div className='flex-1 overflow-y-auto'>
                <ContactInfo
                  onSendMessage={() => {
                    setActiveTab('chats');
                    setMobileView('detail');
                  }}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function ChatView({ mobileView, setMobileView }) {
  const { activeConversation } = useConversationListState();

  useEffect(() => {
    if (activeConversation && window.innerWidth < 768) {
      setMobileView('detail');
    }
  }, [activeConversation, setMobileView]);

  const handleSendMessage = () => {
    const internalSendBtn = document.querySelector(
      '.tuikit-message-input-send, .chat-message-input-send, .chat-send-btn, button[title="Send"], button[aria-label="Send"], .tuikit-message-input button'
    );
    if (internalSendBtn && typeof internalSendBtn.click === 'function') {
      internalSendBtn.click();
      return;
    }

    const inputEl = document.querySelector(
      '.tuikit-message-input textarea, .chat-message-input textarea, .tuikit-message-input [contenteditable="true"], textarea'
    );
    if (inputEl) {
      inputEl.focus();
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      const enterDown = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true,
      });
      inputEl.dispatchEvent(enterDown);
    }
  };

  return (
    <>
      {/* Messages List Column */}
      <div
        className={`${
          mobileView === 'list' ? 'flex' : 'hidden'
        } md:flex w-full md:w-80 lg:w-96 flex-col border-r border-gray-200 h-full`}
      >
        <div className='h-16 flex items-center px-4 border-b bg-gray-50 flex-shrink-0 font-bold text-gray-800 text-lg'>
          Messages
        </div>
        <div className='flex-1 overflow-y-auto min-h-0'>
          <ConversationList
            onSelectConversation={() => {
              setMobileView('detail');
            }}
          />
        </div>
      </div>

      {/* Chat Pane */}
      <div
        className={`${
          mobileView === 'detail' ? 'flex' : 'hidden'
        } md:flex flex-1 flex-col bg-white h-full`}
      >
        {/* Mobile Header Back Button */}
        <div className='md:hidden h-14 flex items-center px-4 border-b bg-white flex-shrink-0 z-10'>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setMobileView('list');
            }}
            className='text-indigo-600 font-bold flex items-center gap-2'
          >
            <IoMdArrowRoundBack size={18} /> Back
          </button>
        </div>

        <div className='flex-1 flex flex-col min-h-0 overflow-hidden relative'>
          <Chat>
            <ChatHeader
              onBack={() => {
                setMobileView('list');
              }}
            />
            <MessageList />

            {/* Input area with Send button */}
            <div className='relative w-full border-t border-gray-200 flex items-center bg-white'>
              <div className='flex-1'>
                <MessageInput />
              </div>
              <button
                type='button'
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleSendMessage}
                className='absolute right-4 bottom-3.5 z-30 p-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 active:scale-95 shadow-md flex items-center justify-center transition-all cursor-pointer'
                title='Send Message'
              >
                <IoSend size={16} />
              </button>
            </div>
          </Chat>
        </div>
      </div>
    </>
  );
}

function TabButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-1.5 md:p-2 w-full transition-all ${
        active
          ? 'text-indigo-400 bg-gray-800 rounded-lg'
          : 'text-gray-400 hover:text-white'
      }`}
    >
      <span className='flex items-center justify-center'>{icon}</span>
      <span className='text-[9px] md:text-[10px] uppercase font-bold mt-1 tracking-wider'>
        {label}
      </span>
    </button>
  );
}

function LoadingScreen() {
  return (
    <div className='h-screen w-full flex items-center justify-center bg-white font-medium text-indigo-600 tracking-widest text-lg'>
      LOADING...
    </div>
  );
}

export default ChatWindow;