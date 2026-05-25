// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract LegacyNote {
    struct Note {
        address author;
        address recipient;
        string title;
        string message;
        uint256 unlockAt;
        bool opened;
        uint256 createdAt;
    }

    Note[] public notes;
    mapping(address => uint256[]) private mySent;
    mapping(address => uint256[]) private myReceived;

    function write(address recipient, string calldata title, string calldata message, uint256 unlockAt) external returns (uint256) {
        require(unlockAt > block.timestamp, "Must be in future");
        uint256 id = notes.length;
        notes.push(Note(msg.sender, recipient, title, message, unlockAt, false, block.timestamp));
        mySent[msg.sender].push(id);
        myReceived[recipient].push(id);
        return id;
    }

    function open(uint256 id) external view returns (string memory, string memory) {
        Note storage n = notes[id];
        require(msg.sender == n.recipient || msg.sender == n.author, "Not authorized");
        require(block.timestamp >= n.unlockAt, "Not unlocked yet");
        return (n.title, n.message);
    }

    function peek(uint256 id) external view returns (address, address, string memory, uint256, bool, uint256) {
        Note storage n = notes[id];
        return (n.author, n.recipient, n.title, n.unlockAt, n.opened, n.createdAt);
    }

    function getMySent() external view returns (uint256[] memory) { return mySent[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return myReceived[msg.sender]; }
    function totalNotes() external view returns (uint256) { return notes.length; }
}
